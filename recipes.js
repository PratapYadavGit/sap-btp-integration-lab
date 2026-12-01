// Illustrative technical recipes. Verify actual SAP adapter/runtime and API contracts.
window.RECIPES={
  6:{title:'Preserve the source key across Request Reply',kind:'Groovy · Cloud Integration',code:`import com.sap.gateway.ip.core.customdev.util.Message
import groovy.json.JsonSlurper
Message processData(Message message) {
    def input = new JsonSlurper().parseText(message.getBody(String))
    if (!(input.invoiceId instanceof String) || !input.invoiceId.trim()) {
        throw new IllegalArgumentException('Missing invoiceId')
    }
    message.setProperty('SourceInvoiceId', input.invoiceId)
    message.setProperty('CompanyCode', input.companyCode)
    return message
}`,notes:'Before Request Reply, save only the keys you need. After the call, read them using getProperty. Preserve the original body only when required; copying large payloads increases memory pressure.'},
  7:{title:'Content Modifier: namespace-aware extraction',kind:'Configuration example',code:`Input XML:
<inv:Invoice xmlns:inv="urn:demo:invoice">
  <inv:CompanyCode>5100</inv:CompanyCode>
</inv:Invoice>

Runtime namespace mapping:
xmlns:inv=urn:demo:invoice

Exchange property:
Name: CompanyCode
Source Type: XPath
Source Value: /inv:Invoice/inv:CompanyCode/text()
Data Type: java.lang.String

Router (Non-XML expression, example):
\${property.CompanyCode} = '5100'`,notes:'Use the expression syntax supported by the chosen router field and test namespace configuration in your tenant. Always define an explicit default route.'},
  9:{title:'Separate HTTP authentication and content failures',kind:'HTTP · conceptual contract',code:`POST /http/demo/invoice HTTP/1.1
Host: <your-runtime-host>
Authorization: Bearer <access-token>
Content-Type: application/json
X-Correlation-ID: INV-001

{"invoiceId":"INV-001","companyCode":"5100"}

Example response categories:
401  Authentication failed
403  Authorization refused
415  Unsupported media type
429  Rate limit / quota
503  Service temporarily unavailable`,notes:'Status codes depend on the actual endpoint. Preserve correlation ID and inspect whether an error originates at the sender, gateway, CPI processing or target. Never share real tokens.'},
  11:{title:'Read service metadata before writing OData',kind:'OData · illustrative calls',code:`GET <service-root>/$metadata

GET <service-root>/<EntitySet>?$select=<Key>,<Name>&$filter=<Key> eq 'V1001'

When the service requires CSRF handling:
GET <service-root>/
X-CSRF-Token: Fetch

POST <service-root>/<EntitySet>
X-CSRF-Token: <returned token>
Cookie: <required session cookies>
Content-Type: application/json
<actual entity body>`,notes:'Entity names, key syntax, CSRF behavior and session requirements depend on the service and adapter. Some adapters handle CSRF token exchange automatically when configured. Check the actual API metadata.'},
  12:{title:'SFTP file delivery contract',kind:'Adapter design checklist',code:`Host: sftp.example.invalid
Port: 22
Directory: /incoming/payments
Credential alias: BANK_SFTP_KEY (example)
Known host: approved server public host key
File name: PAY_5100_001.xml

State transition:
SOURCE_READY -> VALIDATED -> DELIVERED -> ARCHIVED

If archive fails after delivery:
DELIVERED -> ARCHIVE_PENDING -> ARCHIVED
Do not restart at SOURCE_READY without reconciliation.`,notes:'The exact adapter options, file name expressions, temporary file support and server rename behavior are tenant- and server-dependent. Test host-key verification, partial uploads, permissions and delivery acknowledgment.'},
  17:{title:'Map one header and many line items',kind:'Graphical mapping · conceptual',code:`Source                         Target
Invoice/Id                   → Header/Reference
Invoice/CompanyCode          → Header/CompanyCode
Invoice/Item[*]              → Lines/Line[*]
Item/Quantity × Item/Price   → Line/Amount

Input occurrence counts:
Invoice  = 1
Item     = 3

Expected target occurrence counts:
Header   = 1
Line     = 3`,notes:'Set mapping contexts and target cardinality deliberately. Use mapping display/test tools to inspect queues for repeating nodes, suppressed values and optional fields.'},
  19:{title:'Validate JSON without logging sensitive payloads',kind:'Groovy · Cloud Integration',code:`import com.sap.gateway.ip.core.customdev.util.Message
import groovy.json.JsonSlurper

Message processData(Message message) {
    def data = new JsonSlurper().parseText(message.getBody(String))
    ['invoiceId', 'companyCode', 'currency'].each { key ->
        if (!(data[key] instanceof String) || !data[key].trim()) {
            throw new IllegalArgumentException('Missing or invalid ' + key)
        }
    }
    if (!(data.amount instanceof Number) || data.amount <= 0) {
        throw new IllegalArgumentException('Invalid invoice amount')
    }
    message.setProperty('InvoiceId', data.invoiceId)
    return message
}`,notes:'This example assumes an object with a positive invoice amount. Adapt credit memo validation, currency precision, exception handling and JSON parsing limits to the real contract. Do not log the entire payload.'},
  20:{title:'XSLT for a repeating XML structure',kind:'XSLT 1.0 · teaching schema',code:`<xsl:stylesheet version="1.0"
 xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="xml" indent="yes"/>
  <xsl:template match="/Invoice">
    <Posting>
      <Reference><xsl:value-of select="Id"/></Reference>
      <Lines>
        <xsl:for-each select="Item">
          <Line><Amount><xsl:value-of select="Amount"/></Amount></Line>
        </xsl:for-each>
      </Lines>
    </Posting>
  </xsl:template>
</xsl:stylesheet>`,notes:'Input is an unnamespaced teaching schema. Use namespace prefixes for real namespaced inputs, and validate against the target schema. Check the supported XSLT engine/version in the runtime.'},
  24:{title:'Idempotency at the business boundary',kind:'Pseudocode · recovery algorithm',code:`key = sourceSystem + companyCode + sourceInvoiceId
lookup = receiver.lookupByExternalReference(key)
if lookup.exists:
    return existing_document

try:
    result = receiver.createInvoice(payload, key)
    record_result(key, result)
catch ambiguous_timeout:
    mark_pending_reconciliation(key)
    // Do not issue an unconditional second create.
    // Reconcile using the receiver contract.`,notes:'Lookup-then-create alone is race-prone. Enforce atomic receiver uniqueness or a supported idempotency mechanism where possible. Middleware idempotency alone cannot make a remote commit and local success record atomic.'},
  35:{title:'Bulk journal entry confirmation correlation',kind:'SOAP · simplified structure (not WSDL)',code:`Request MessageHeader ID: BULK-001
  Entry source ID: JE-001   Debit 100 / Credit 100
  Entry source ID: JE-002   Debit  75 / Credit  75

HTTP acknowledgement: ACCEPTED

Independent business confirmation:
  JE-001 -> POSTED / Document 900001
  JE-002 -> REJECTED / Account validation

Reconciliation record:
BULK-001 | JE-001 | POSTED   | 900001
BULK-001 | JE-002 | REJECTED | <no document>`,notes:'Use the actual SAP WSDL, MessageHeader and business confirmation fields rather than copying this pseudo-payload. The outgoing confirmation endpoint and authentication must be configured and tested independently.'},
  36:{title:'Binary-safe payment pipeline and recovery',kind:'Groovy · byte length example',code:`import com.sap.gateway.ip.core.customdev.util.Message
Message processData(Message message) {
    byte[] bytes = message.getBody(byte[])
    if (bytes == null || bytes.length == 0) {
        throw new IllegalArgumentException('Empty payment file')
    }
    message.setProperty('FileByteLength', bytes.length)
    message.setBody(bytes)
    return message
}`,notes:'This preserves bytes in the script but materializes the full file in memory. For large files use supported streaming approaches where possible. Add strict XML validation and durable delivery/reconciliation separately; never strip arbitrary bytes or archive an unconfirmed transfer.'}
};
