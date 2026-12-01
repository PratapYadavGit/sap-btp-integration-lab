window.CASES_V4 = {
  "1": {
    "title": "Procurement portal on BTP",
    "goal": "Choose the right service boundary before building any interface.",
    "scenario": "A purchasing portal must submit supplier invoices and show status without embedding ERP posting rules in a custom application.",
    "steps": [
      {
        "name": "Portal",
        "detail": "Authenticate the buyer and submit a stable external reference to a governed endpoint. The portal owns user interaction, not accounting validation.",
        "state": "POST /invoices, reference P-1042"
      },
      {
        "name": "API gateway",
        "detail": "If external governance is required, validate credentials, enforce quota and forward only allowed headers. Do not transform accounting lines here.",
        "state": "Authenticated request; correlation P-1042"
      },
      {
        "name": "Cloud Integration",
        "detail": "Validate required transport fields, map source reference to the agreed ERP contract, and use an adapter matching the released API.",
        "state": "Canonical invoice → ERP request"
      },
      {
        "name": "S/4HANA",
        "detail": "Check supplier, company, tax and posting period using ERP rules. Return a document or a business rejection; persist status for portal retrieval.",
        "state": "Document 5100001234, fiscal year 2026 (illustrative)"
      }
    ],
    "prereq": "Released S/4 invoice API, BTP identity trust, Integration Suite entitlement; separate portal runtime if needed.",
    "input": "{\n  \"reference\": \"P-1042\",\n  \"supplier\": \"V1001\",\n  \"amount\": 1250,\n  \"currency\": \"USD\"\n}",
    "output": "{\n  \"reference\": \"P-1042\",\n  \"state\": \"POSTED\",\n  \"document\": \"5100001234\",\n  \"year\": \"2026\"\n}",
    "fault": "If ERP returns a posting-period error, report the rejection rather than creating an alternative accounting rule on BTP.",
    "test": "Submit a valid reference and a closed-period invoice; verify one accounting document and one business rejection. Record service ownership, trust boundary and availability requirements.",
    "ref": "https://help.sap.com/docs/integration-suite/sap-integration-suite/capabilities"
  },
  "2": {
    "title": "Separate DEV, QA and production accounts",
    "goal": "Understand account hierarchy, quota and access isolation.",
    "scenario": "A finance program has three environments and needs separate credentials and integration runtimes with controlled administration.",
    "steps": [
      {
        "name": "Account explorer",
        "detail": "Create or select the directory and create three subaccounts in the approved region. Region selection is a deployment and data-residency decision.",
        "state": "3 subaccount IDs recorded"
      },
      {
        "name": "Entitlements",
        "detail": "Distribute purchased Integration Suite service plans to each subaccount; inspect available quota rather than assuming a fixed quantity.",
        "state": "Plan assigned to DEV/QA/PRD"
      },
      {
        "name": "Trust and roles",
        "detail": "Configure identity trust and assign least-privilege role collections to developers, operators and administrators separately. Avoid giving DEV developers PRD admin rights.",
        "state": "DEV designer; PRD operator; provisioner restricted"
      },
      {
        "name": "Subscriptions",
        "detail": "Subscribe and provision each required runtime independently. Save endpoints, role assignments, technical owners and planned transport route.",
        "state": "Distinct runtime URLs and credential aliases"
      }
    ],
    "prereq": "Global-account administrator; purchased service plan available in intended region; agreed naming and ownership.",
    "input": "{\n  \"global\": \"Finance-Group\",\n  \"directory\": \"Integration\",\n  \"subaccounts\": [\n    \"FIN-DEV\",\n    \"FIN-QA\",\n    \"FIN-PRD\"\n  ],\n  \"region\": \"approved-region\"\n}",
    "output": "{\n  \"DEV\": \"design/test\",\n  \"QA\": \"controlled validation\",\n  \"PRD\": \"restricted operations\",\n  \"transport\": \"DEV → QA → PRD\"\n}",
    "fault": "An entitlement may be visible globally but absent in the subaccount; verify plan allocation, region availability and user permission before provisioning.",
    "test": "A DEV designer can edit a flow but cannot modify PRD; verify no shared productive secrets and document entitlement ownership.",
    "ref": "https://help.sap.com/docs/btp/sap-business-technology-platform/account-model"
  },
  "3": {
    "title": "Provision a first Cloud Integration endpoint",
    "goal": "Distinguish the managed runtime from a CF application.",
    "scenario": "A new sandbox needs a simple endpoint to confirm connectivity before building a business integration.",
    "steps": [
      {
        "name": "BTP cockpit",
        "detail": "Subscribe to Integration Suite under Instances and Subscriptions using your eligible plan. Assign required role collections to the provisioning user.",
        "state": "Subscription active"
      },
      {
        "name": "Suite home",
        "detail": "Activate Cloud Integration capability, wait until ready, and assign designers and operators their appropriate permissions. CF org/spaces may be needed for service instances, not for manually hosting CPI.",
        "state": "Managed runtime ready"
      },
      {
        "name": "Design",
        "detail": "Create package DEMO_FOUNDATION, add integration flow HealthCheck with HTTPS sender and Content Modifier returning a constant JSON body. Save a version and deploy.",
        "state": "HTTPS address /health-demo"
      },
      {
        "name": "Authenticate and invoke",
        "detail": "Configure supported inbound authentication and authorization; obtain the runtime endpoint from monitoring. POST JSON via an authorized client and inspect response/MPL.",
        "state": "HTTP 200 + monitor entry"
      }
    ],
    "prereq": "Integration Suite service entitlement, subscription, appropriate provisioning and design roles; inbound authentication configuration.",
    "input": "{\n  \"environment\": \"DEV\",\n  \"endpoint\": \"/health-demo\",\n  \"body\": {\n    \"ping\": \"finance\"\n  }\n}",
    "output": "{\n  \"status\": \"READY\",\n  \"environment\": \"DEV\"\n}",
    "fault": "403 means an identity may be authenticated but lacks the required messaging authorization; verify role/scopes rather than recreating the runtime.",
    "test": "Verify authorized call returns JSON; unauthorized call is rejected; deployment status is started. Never use a public unauthenticated health endpoint as a production default.",
    "ref": "https://help.sap.com/docs/integration-suite/sap-integration-suite/working-with-integration-suite-home"
  },
  "4": {
    "title": "Order event plus governed status API",
    "goal": "Combine Integration Suite capabilities without unnecessary hops.",
    "scenario": "An order platform needs reliable event delivery to finance and a synchronous status query for customer service.",
    "steps": [
      {
        "name": "Publisher",
        "detail": "Publish an order-created event with stable event ID and order key; avoid embedding unnecessary customer details.",
        "state": "Topic orders/created (illustrative)"
      },
      {
        "name": "Event broker",
        "detail": "Create a finance queue subscribed to the topic; optionally separate analytics queue for independent processing. Configure consume/publish permissions.",
        "state": "Two independent subscriptions"
      },
      {
        "name": "Cloud Integration",
        "detail": "Consume via a supported broker adapter, map order data and update target using duplicate-safe processing. Persist business status in the owning application.",
        "state": "Finance order SO-701 accepted"
      },
      {
        "name": "API Management",
        "detail": "Expose a separate GET /orders/SO-701/status proxy to the status service; authenticate caller and enforce contract/traffic controls.",
        "state": "Status query returns current business state"
      }
    ],
    "prereq": "Cloud Integration, API Management and Event Mesh availability; event publisher authorization; finance endpoint contract.",
    "input": "{\n  \"eventId\": \"E-701\",\n  \"type\": \"OrderCreated\",\n  \"order\": \"SO-701\",\n  \"amount\": 250\n}",
    "output": "{\n  \"order\": \"SO-701\",\n  \"finance\": \"ACCEPTED\",\n  \"eventId\": \"E-701\"\n}",
    "fault": "Analytics offline should not block finance when separate queues are used. The API status call must not equate broker acceptance with business completion.",
    "test": "Disconnect analytics, publish once, confirm finance proceeds, then reconnect and verify analytics catches up; check access to status API.",
    "ref": "https://help.sap.com/docs/integration-suite/sap-integration-suite/capabilities"
  },
  "5": {
    "title": "Build and deploy a purchase-order echo flow",
    "goal": "Trace an iFlow from design to runtime.",
    "scenario": "A procurement team wants an endpoint that validates a reference and returns a deterministic acknowledgement for connectivity testing.",
    "steps": [
      {
        "name": "Design package",
        "detail": "Create package DEMO_PO and artifact PO_Ack. Add sender participant, HTTPS adapter address /po-ack and integration process with Start/End.",
        "state": "Undeployed artifact"
      },
      {
        "name": "Content Modifier",
        "detail": "Extract /Order/Id into exchange property OrderId using XPath; set Content-Type application/json on the response.",
        "state": "OrderId=PO-9001"
      },
      {
        "name": "Response",
        "detail": "Use a controlled response builder (e.g. Groovy JsonOutput) for safe JSON escaping; reject missing ID in a validation branch. No receiver needed for echo.",
        "state": "{\"orderId\":\"PO-9001\",\"status\":\"RECEIVED\"}"
      },
      {
        "name": "Lifecycle",
        "detail": "Save version, deploy, check Manage Integration Content for started state, then POST from client. Change in design alone does not update deployed runtime.",
        "state": "Version 1.0 started; MPL visible"
      }
    ],
    "prereq": "Design access, HTTPS sender authorization, mock client; no productive data.",
    "input": "<Order><Id>PO-9001</Id><Amount>200</Amount></Order>",
    "output": "{\n  \"orderId\": \"PO-9001\",\n  \"status\": \"RECEIVED\"\n}",
    "fault": "Endpoint 404 may indicate wrong address or undeployed flow; confirm deployed runtime URL and exact path, not design UI URL.",
    "test": "Send valid XML and missing ID. Check response status and MPL; deploy a changed response in DEV and verify version behavior.",
    "ref": "https://help.sap.com/docs/cloud-integration/sap-cloud-integration/elements-of-integration-flow"
  },
  "6": {
    "title": "Preserve correlation across a receiver call",
    "goal": "Learn message exchange semantics with real state snapshots.",
    "scenario": "A sales order call replaces the payload with a backend response, but the original order reference must survive.",
    "steps": [
      {
        "name": "Inbound",
        "detail": "Read body and copy allowed correlation header to property CorrId; extract order into property OrderId. Do not blindly propagate caller headers.",
        "state": "CorrId=C-25; OrderId=SO-25"
      },
      {
        "name": "Mapping",
        "detail": "Replace body with target request fields while preserving exchange properties. Set only required outbound headers, e.g. Content-Type.",
        "state": "{\"externalRef\":\"SO-25\",\"netAmount\":75}"
      },
      {
        "name": "Request Reply",
        "detail": "Backend returns a new body. Headers may be altered by adapter handling; original payload is no longer the current body.",
        "state": "{\"document\":\"700025\"}"
      },
      {
        "name": "Response builder",
        "detail": "Read document from body and OrderId/CorrId from properties; set controlled response header and compose business response.",
        "state": "X-Correlation-ID=C-25"
      }
    ],
    "prereq": "HTTPS sender and request-reply receiver or local mock; agreed correlation header.",
    "input": "{\n  \"body\": {\n    \"order\": \"SO-25\",\n    \"amount\": 75\n  },\n  \"headers\": {\n    \"X-Correlation-ID\": \"C-25\"\n  },\n  \"properties\": {}\n}",
    "output": "{\n  \"body\": {\n    \"order\": \"SO-25\",\n    \"document\": \"700025\"\n  },\n  \"headers\": {\n    \"X-Correlation-ID\": \"C-25\"\n  }\n}",
    "fault": "Reading order from the post-call body yields null because it now contains only document. Avoid retaining entire sensitive payload as a property unnecessarily.",
    "test": "Inspect exchange at each stage with a synthetic payload; assert original correlation is present after request-reply and no Authorization header is copied to logs.",
    "ref": "https://help.sap.com/docs/cloud-integration/sap-cloud-integration/integration-capabilities"
  },
  "7": {
    "title": "Extract payment metadata with Content Modifier",
    "goal": "Configure expressions and understand evaluation order.",
    "scenario": "An inbound payment XML needs a filename, run ID and currency for downstream routing.",
    "steps": [
      {
        "name": "Extract",
        "detail": "In Exchange Property tab, configure RunId XPath /Payment/RunId/text(), Company XPath /Payment/Company/text(), Currency XPath /Payment/Currency/text(), datatype java.lang.String.",
        "state": "RunId=R100; Company=5100; Currency=USD"
      },
      {
        "name": "Set headers",
        "detail": "In a subsequent Content Modifier set header CamelFileName with Expression PAY_${property.Company}_${property.RunId}.xml. Validate filename components against allowlist.",
        "state": "CamelFileName=PAY_5100_R100.xml"
      },
      {
        "name": "Route",
        "detail": "Use Non-XML condition ${property.Currency} = 'USD' for USD branch; explicit fallback for unsupported currency.",
        "state": "USD route selected"
      },
      {
        "name": "Receiver",
        "detail": "Configure receiver filename from the permitted header or adapter expression according to adapter contract; preserve body XML.",
        "state": "PAY_5100_R100.xml"
      }
    ],
    "prereq": "Valid XML contract without namespaces for this exercise; Content Modifier and Router steps.",
    "input": "<Payment><RunId>R100</RunId><Company>5100</Company><Currency>USD</Currency><Amount>1250</Amount></Payment>",
    "output": "{\n  \"properties\": {\n    \"RunId\": \"R100\",\n    \"Company\": \"5100\",\n    \"Currency\": \"USD\"\n  },\n  \"filename\": \"PAY_5100_R100.xml\",\n  \"route\": \"USD\"\n}",
    "fault": "Namespace-qualified XML will not match unqualified XPath. Configure namespace mappings and qualified XPath; reject missing mandatory values.",
    "test": "Change company to 5200 and currency to EUR; expected filename changes and fallback route is selected. Validate actual adapter header handling.",
    "ref": "https://help.sap.com/docs/cloud-integration/sap-cloud-integration/integration-capabilities"
  },
  "8": {
    "title": "Route expense approvals by validity and value",
    "goal": "Design mutually exclusive routing conditions.",
    "scenario": "A finance interface must reject invalid expenses, send high-value items for approval and post ordinary items.",
    "steps": [
      {
        "name": "Validate",
        "detail": "Check mandatory fields and numeric amount; normalize Valid to true/false. Missing value is a rejection, not a low-value item.",
        "state": "Valid=false; Amount=8000"
      },
      {
        "name": "Router",
        "detail": "Configure exclusive conditions: /Expense/Valid = 'false'; /Expense/Valid = 'true' and number(/Expense/Amount) > 5000; valid and <= 5000. Use default rejection.",
        "state": "Only rejection branch matches"
      },
      {
        "name": "Process",
        "detail": "Call rejection handler with explicit reason; valid high-value route goes to approval, ordinary route to posting. Use local integration processes for reusable logic.",
        "state": "Reject EX-80; no posting call"
      },
      {
        "name": "Respond",
        "detail": "Normalize outcome with reference, selected route and reason. Ensure error route does not imply successful posting.",
        "state": "Status REJECTED"
      }
    ],
    "prereq": "Canonical XML message; numeric amount validation before Router; mock endpoints.",
    "input": "<Expense><Id>EX-80</Id><Valid>false</Valid><Amount>8000</Amount></Expense>",
    "output": "{\n  \"expense\": \"EX-80\",\n  \"route\": \"REJECT\",\n  \"reason\": \"Invalid expense\"\n}",
    "fault": "A value-only condition could match invalid expenses. Make branches mutually exclusive and handle unknown Valid explicitly.",
    "test": "Test invalid 8000, valid 5001, valid 5000 and missing amount; expect reject, approval, posting and validation error respectively.",
    "ref": "https://help.sap.com/docs/cloud-integration/sap-cloud-integration/integration-capabilities"
  },
  "9": {
    "title": "Call a REST inventory service over HTTPS",
    "goal": "Configure an inbound endpoint and outbound HTTP receiver.",
    "scenario": "A portal asks for stock of one SKU and must distinguish business not-found from technical outage.",
    "steps": [
      {
        "name": "HTTPS sender",
        "detail": "Expose /inventory/check; authorize caller and validate SKU/plant allowlist. Use POST for this demo request body.",
        "state": "Accepted correlation INVCHK-42"
      },
      {
        "name": "Request Reply",
        "detail": "Configure HTTP receiver with GET and fixed approved host; build encoded query from validated parameters, e.g. /stock?sku=MAT-42&plant=1000. Configure credential alias and timeout.",
        "state": "GET /stock?sku=MAT-42&plant=1000"
      },
      {
        "name": "Receiver response",
        "detail": "Mock returns 200 JSON with available quantity; map response to stable portal contract. Separate 404, 401/403 and transient 5xx via exception handling.",
        "state": "{\"onHand\":37,\"reserved\":12}"
      },
      {
        "name": "Return",
        "detail": "Compute available=25 only if those fields mean physical and reserved quantity by contract. Return JSON and controlled HTTP response code.",
        "state": "HTTP 200"
      }
    ],
    "prereq": "Mock HTTPS receiver, TLS trust, supported outbound authentication, API contract.",
    "input": "{\n  \"sku\": \"MAT-42\",\n  \"plant\": \"1000\"\n}",
    "output": "{\n  \"sku\": \"MAT-42\",\n  \"plant\": \"1000\",\n  \"available\": 25\n}",
    "fault": "Receiver timeout is not zero inventory. Return technical error or explicit unknown state; do not leak target credentials or raw exception.",
    "test": "Mock 200, 404, 503 and timeout; verify contract and bounded retry only for safe GET calls.",
    "ref": "https://help.sap.com/docs/cloud-integration/sap-cloud-integration/integration-capabilities"
  },
  "10": {
    "title": "Asynchronous freight booking SOAP",
    "goal": "Differentiate SOAP envelope, transport acknowledgement and later business confirmation.",
    "scenario": "A carrier accepts bookings asynchronously; a separate callback reports the confirmed booking number.",
    "steps": [
      {
        "name": "Build request",
        "detail": "Import WSDL and choose binding/operation. Map canonical payload to its exact namespace, structure and SOAP version; assign unique reference.",
        "state": "SOAP Body: booking reference SHIP-11 (fragment, not full WSDL message)"
      },
      {
        "name": "Submit",
        "detail": "Configure SOAP receiver address and authentication; invoke one-way or async operation as specified. Save request correlation before sending.",
        "state": "Transport accepted; status PENDING"
      },
      {
        "name": "Callback",
        "detail": "Deploy separate SOAP sender flow for confirmation contract. Authenticate carrier, extract SHIP-11, look up pending booking and validate callback identity.",
        "state": "<Confirmation><Reference>SHIP-11</Reference><Booking>C-99</Booking></Confirmation>"
      },
      {
        "name": "Reconcile",
        "detail": "Update booking state only from validated confirmation; ignore repeat callbacks using stable confirmation identity. Alert overdue records.",
        "state": "Booking C-99 confirmed"
      }
    ],
    "prereq": "Actual WSDLs for request and callback, TLS/authentication, callback endpoint and correlation store.",
    "input": "<BookShipment><Reference>SHIP-11</Reference><WeightKg>120</WeightKg></BookShipment>",
    "output": "{\n  \"reference\": \"SHIP-11\",\n  \"booking\": \"C-99\",\n  \"state\": \"CONFIRMED\"\n}",
    "fault": "No callback within SLA means unknown/pending, not rejection; check carrier before replaying a potentially accepted booking.",
    "test": "Send mock acceptance followed by success, duplicate and unknown-reference callbacks; only known booking updates once.",
    "ref": "https://help.sap.com/docs/cloud-integration/sap-cloud-integration/integration-capabilities"
  },
  "11": {
    "title": "Read S/4 products with OData pagination",
    "goal": "Handle OData entity sets, query options and continuation links.",
    "scenario": "A catalog service replicates materials for a plant without downloading all entities in one giant response.",
    "steps": [
      {
        "name": "Metadata",
        "detail": "Check V2 service metadata and entity set A_Product in target system. For V4 use its own service URL and metadata, not a renamed V2 URL.",
        "state": "Product and ProductType fields verified"
      },
      {
        "name": "Adapter",
        "detail": "Configure OData V2 receiver address and Query operation with resource path and query options; use matching auth and network settings.",
        "state": "Page 1: MAT1/FERT, MAT2/ROH"
      },
      {
        "name": "Pagination",
        "detail": "If response includes continuation (V2 d.__next; V4 @odata.nextLink), follow it using adapter-supported paging or controlled HTTP loop; do not invent skip tokens. Validate same approved target.",
        "state": "Page 2: MAT3/HALB"
      },
      {
        "name": "Normalize",
        "detail": "Accumulate or stream normalized records; persist delta checkpoint only after confirmed target delivery. Keep product identifiers as strings.",
        "state": "3 records, no next link"
      }
    ],
    "prereq": "Released OData service with product entity set; read authorization; inspect $metadata for field and key names.",
    "input": "GET /sap/opu/odata/sap/API_PRODUCT_SRV/A_Product?$select=Product,ProductType&$top=2",
    "output": "{\n  \"products\": [\n    {\n      \"id\": \"MAT1\",\n      \"type\": \"FERT\"\n    },\n    {\n      \"id\": \"MAT2\",\n      \"type\": \"ROH\"\n    },\n    {\n      \"id\": \"MAT3\",\n      \"type\": \"HALB\"\n    }\n  ],\n  \"count\": 3\n}",
    "fault": "For write operations CSRF/session handling depends on adapter and service; a successful GET does not prove POST permission. Avoid unbounded paging loops.",
    "test": "Mock two pages and a repeated continuation; ensure 3 unique records and cycle detection; compare with service metadata and actual response serialization.",
    "ref": "https://api.sap.com/"
  },
  "12": {
    "title": "Secure daily inventory file pickup",
    "goal": "Configure SFTP polling, file completeness and archive responsibility.",
    "scenario": "A warehouse drops a CSV every night; CPI transfers validated data to a staging receiver.",
    "steps": [
      {
        "name": "Sender adapter",
        "detail": "Configure host:22, /inbound, file pattern STOCK_*.csv, approved authentication alias, host verification and polling schedule. Agree read-lock/completeness behavior with producer.",
        "state": "Ready file selected; temporary .tmp excluded"
      },
      {
        "name": "Validate",
        "detail": "Read bytes using specified encoding; check CSV header, rows and quantity. Reject malformed data before calling receiver.",
        "state": "2 rows; quantity total 49"
      },
      {
        "name": "Deliver",
        "detail": "Map to target staging contract; use filename and content digest as delivery evidence. Treat target commit separately from file pickup.",
        "state": "Target confirms batch B-1201"
      },
      {
        "name": "Post-processing",
        "detail": "Configure sender post-processing consistent with success behavior (move/delete/retain as supported); route permanent rejects to controlled quarantine. Record delivery outcome for archive-only recovery.",
        "state": "File moved to /processed after accepted staging"
      }
    ],
    "prereq": "SFTP account and approved SSH host key, inbound/processed/error folders, agreed atomic rename or ready-marker protocol.",
    "input": "File: STOCK_20261201.csv\nMaterial,Plant,Qty\nMAT1,1000,42\nMAT2,1000,7",
    "output": "{\n  \"file\": \"STOCK_20261201.csv\",\n  \"rows\": 2,\n  \"totalQty\": 49,\n  \"batch\": \"B-1201\",\n  \"state\": \"ARCHIVED\"\n}",
    "fault": "Archive failure after target commit is not permission to deliver again. Reconcile batch ID and retry archive operation only.",
    "test": "Upload .tmp then rename; confirm only final file picked. Simulate corrupt CSV and unavailable target; verify no loss or duplicate staging.",
    "ref": "https://help.sap.com/docs/cloud-integration/sap-cloud-integration/configure-sftp-sender-adapter"
  },
  "13": {
    "title": "Replicate material via IDoc and read details via RFC",
    "goal": "Choose asynchronous IDoc delivery versus synchronous remote function.",
    "scenario": "ERP publishes a material master change; a legacy consumer also needs an authorized lookup of plant attributes.",
    "steps": [
      {
        "name": "ERP outbound",
        "detail": "Configure agreed MATMAS message/basic type and receiver partner; verify generated IDoc in ERP monitoring. Sample shown is a fragment; use complete exported schema.",
        "state": "IDoc number and material key captured"
      },
      {
        "name": "Cloud Integration",
        "detail": "Configure supported IDoc sender endpoint and ERP connection; map material number without stripping leading zeros unless target contract requires.",
        "state": "Canonical material 000000000000000123"
      },
      {
        "name": "Optional lookup",
        "detail": "If business needs enrichment, configure approved RFC receiver via supported connectivity with allowlisted function and import parameters. Keep read-only operation separate from IDoc acknowledgement.",
        "state": "Plant=1000; status=ACTIVE (mock)"
      },
      {
        "name": "Deliver and monitor",
        "detail": "Send canonical material to target; track target result and original IDoc number. ERP dispatch status alone does not establish consumer commit.",
        "state": "Target material accepted"
      }
    ],
    "prereq": "ERP partner profile/ports for IDoc, released or approved RFC-enabled function, Cloud Connector where required, credentials and authorization.",
    "input": "<MATMAS05><IDOC><EDI_DC40><MESTYP>MATMAS</MESTYP></EDI_DC40><E1MARAM><MATNR>000000000000000123</MATNR></E1MARAM></IDOC></MATMAS05>",
    "output": "{\n  \"material\": \"000000000000000123\",\n  \"plant\": \"1000\",\n  \"status\": \"ACTIVE\"\n}",
    "fault": "RFC unavailable during enrichment: persist/retry based on delivery design; do not acknowledge final business completion merely because IDoc transport succeeded.",
    "test": "Compare ERP IDoc number and CPI MPL; verify lookup authorization, target commit, duplicate replay and material key formatting.",
    "ref": "https://api.sap.com/"
  },
  "14": {
    "title": "Queue customer updates and reuse a synchronous subflow",
    "goal": "Distinguish durable JMS from in-tenant ProcessDirect.",
    "scenario": "A CRM can accept a receipt immediately, while its ERP target may be down for minutes.",
    "steps": [
      {
        "name": "Producer flow",
        "detail": "HTTPS sender validates request envelope; JMS receiver writes to queue CRM.UPDATE. Return accepted only after durable enqueue according to runtime behavior.",
        "state": "Receipt CRM-99; queued, not updated"
      },
      {
        "name": "Consumer flow",
        "detail": "JMS sender consumes CRM.UPDATE with configured concurrency and retry policy. Call mapping helper via ProcessDirect address /normalizeCustomer if reusable.",
        "state": "Normalized city PUNE"
      },
      {
        "name": "Receiver",
        "detail": "Call ERP update with stable business key or target-supported idempotency. Success lets message complete; temporary failure must propagate for retry.",
        "state": "ERP update confirmed on attempt 2"
      },
      {
        "name": "Operate",
        "detail": "Inspect queue backlog and MPL, set retry limits/age and controlled quarantine handling. ProcessDirect is synchronous in tenant and not durable buffering.",
        "state": "Queue drained; CRM-99 completed"
      }
    ],
    "prereq": "Eligible JMS resources, two iFlows, target test endpoint and stable request ID.",
    "input": "{\n  \"requestId\": \"CRM-99\",\n  \"customer\": \"C99\",\n  \"city\": \"Pune\"\n}",
    "output": "{\n  \"requestId\": \"CRM-99\",\n  \"status\": \"UPDATED\",\n  \"attempts\": 2\n}",
    "fault": "Catching an exception and ending normally can prevent JMS retry. A permanent business error needs explicit quarantine, not endless retry.",
    "test": "Make first call fail 503 then succeed; verify same key is retried and one update occurs. Test permanent invalid input and queue visibility.",
    "ref": "https://help.sap.com/docs/integration-suite/sap-integration-suite/communication-between-integration-flows"
  },
  "15": {
    "title": "Reach a private S/4 OData service through Cloud Connector",
    "goal": "Design least-privilege hybrid connectivity.",
    "scenario": "A managed CPI tenant must read a private ERP API without opening inbound internet access to the ERP network.",
    "steps": [
      {
        "name": "Connect",
        "detail": "In Cloud Connector connect to the correct BTP subaccount/region using approved setup; assign location ID DC1 if landscape requires it.",
        "state": "Subaccount tunnel connected"
      },
      {
        "name": "Map system",
        "detail": "Add HTTP(S) system mapping from actual internal ERP host/port to virtual erp-vh:443. Expose only the required service path and descendants where necessary.",
        "state": "Virtual system accessible; restricted path"
      },
      {
        "name": "Configure CPI",
        "detail": "Use virtual address in supported receiver adapter, Proxy Type On-Premise and matching Location ID where exposed. Select approved ERP authentication and validate protocol/TLS setup.",
        "state": "GET approved virtual path"
      },
      {
        "name": "Verify",
        "detail": "Run supported connectivity test or deploy a small read flow, inspect connector logs and ERP authorization. No need to expose actual internal host to sender.",
        "state": "HTTP 200 from ERP"
      }
    ],
    "prereq": "Installed Cloud Connector with administrator access; subaccount association, ERP technical user, supported adapter proxy type.",
    "input": "{\n  \"virtualHost\": \"erp-vh\",\n  \"virtualPort\": 443,\n  \"path\": \"/sap/opu/odata/sap/API_PRODUCT_SRV/\",\n  \"locationId\": \"DC1\"\n}",
    "output": "{\n  \"connection\": \"CONNECTED\",\n  \"virtualHost\": \"erp-vh\",\n  \"resource\": \"API_PRODUCT_SRV\",\n  \"read\": \"OK\"\n}",
    "fault": "Cloud Connector tunnel healthy but HTTP 403 can mean resource restriction or ERP authorization. Check connector mapping and target logs separately.",
    "test": "Allowed API works; unexposed path is denied; wrong location ID fails; prove ERP authorization remains restricted.",
    "ref": "https://help.sap.com/docs/cloud-integration/sap-cloud-integration/integration-capabilities"
  },
  "16": {
    "title": "Convert a warehouse CSV into validated JSON",
    "goal": "Understand encoding, schema, types and conversion boundaries.",
    "scenario": "A warehouse sends a UTF-8 CSV with material quantities; the target expects a typed JSON array.",
    "steps": [
      {
        "name": "Parse CSV",
        "detail": "Use CSV to XML Converter with schema and agreed record structure or a supported CSV parser for quoting. Preserve material and plant as strings.",
        "state": "<Stock><Item><Material>000123</Material><Plant>1000</Plant><Quantity>42</Quantity></Item>...</Stock>"
      },
      {
        "name": "Validate",
        "detail": "Use XML Validator with XSD enforcing mandatory elements and nonnegative integer Quantity. Reject mismatched delimiter/header before conversion.",
        "state": "2 valid records"
      },
      {
        "name": "Transform",
        "detail": "Map canonical XML to target fields; explicitly set Quantity as integer when building JSON. XML to JSON converter behavior depends on configuration and schema; inspect arrays/types.",
        "state": "items[0].material=\"000123\"; qty=42"
      },
      {
        "name": "Deliver",
        "detail": "Set Content-Type application/json and send to staging endpoint. Validate target JSON contract including one-row array behavior.",
        "state": "HTTP mock accepted; count=2"
      }
    ],
    "prereq": "Agreed CSV delimiter/quote rules and header, canonical XSD for XML conversion, target JSON schema.",
    "input": "Material,Plant,Quantity\n000123,1000,42\n000124,1000,7",
    "output": "{\n  \"items\": [\n    {\n      \"material\": \"000123\",\n      \"plant\": \"1000\",\n      \"qty\": 42\n    },\n    {\n      \"material\": \"000124\",\n      \"plant\": \"1000\",\n      \"qty\": 7\n    }\n  ]\n}",
    "fault": "A naive split on comma fails on quoted fields containing commas; stripping leading zeros corrupts material keys. Test Unicode and empty cells.",
    "test": "Use two rows, one row, quoted text, invalid quantity and missing header. Assert array shape and numeric quantities against expected contract.",
    "ref": "https://help.sap.com/docs/cloud-integration/sap-cloud-integration/integration-capabilities"
  },
  "17": {
    "title": "Map a nested purchase order graphically",
    "goal": "Learn source and target schemas, context and function mapping.",
    "scenario": "A purchasing system sends header currency and multiple items; the target needs a line total and currency on each item.",
    "steps": [
      {
        "name": "Schemas",
        "detail": "Define Order/Item cardinality 1..unbounded and target Purchase/Line repeating group. Import XSDs into mapping editor.",
        "state": "Source and target trees loaded"
      },
      {
        "name": "Direct links",
        "detail": "Link Id→Reference and Item/Sku→Line/Material. Map repeating item context to target line creation; do not collapse the item queue.",
        "state": "Line A and B created"
      },
      {
        "name": "Functions",
        "detail": "Multiply Qty and Price in matching item context; distribute header currency to each line using appropriate context functions (e.g. useOneAsMany with aligned queues).",
        "state": "A=24 USD; B=15 USD"
      },
      {
        "name": "Test",
        "detail": "Simulate message mapping with sample XML; inspect target output and queue contexts. Attach mapping step to iFlow and validate against target XSD.",
        "state": "2 target lines"
      }
    ],
    "prereq": "Source/target XSD with repeating Item element; message mapping artifact in a package.",
    "input": "<Order><Id>PO-7</Id><Currency>USD</Currency><Item><Sku>A</Sku><Qty>2</Qty><Price>12</Price></Item><Item><Sku>B</Sku><Qty>3</Qty><Price>5</Price></Item></Order>",
    "output": "<Purchase><Reference>PO-7</Reference><Line><Material>A</Material><Total>24</Total><Currency>USD</Currency></Line><Line><Material>B</Material><Total>15</Total><Currency>USD</Currency></Line></Purchase>",
    "fault": "Using one header value with incompatible item contexts may create missing or incorrect lines. Inspect queue and cardinality rather than adding arbitrary context-removal functions.",
    "test": "Run 0, 1 and 2 items and missing price; verify order, line count and total 39. Try Mapping Arena for field-level practice; it does not model full SAP context queues.",
    "ref": "https://help.sap.com/docs/cloud-integration/sap-cloud-integration/integration-capabilities"
  },
  "18": {
    "title": "Translate external company codes and partner-specific rules",
    "goal": "Separate code translation from partner configuration.",
    "scenario": "Two suppliers use external company code US01 and different receiver formats. Their mappings must change without embedding each code in Groovy.",
    "steps": [
      {
        "name": "Value Mapping",
        "detail": "Create mapping tuple Source agency EXT_FIN, identifier COMPANY, value US01 → Target agency S4, identifier BUKRS, value 5100. Deploy artifact before runtime lookup.",
        "state": "US01 → 5100"
      },
      {
        "name": "Partner Directory",
        "detail": "Maintain partner ACME with agreed parameters such as format=XML and routeKey=US_FIN; identify partner from trusted credentials or verified contract, not arbitrary payload alone.",
        "state": "ACME format XML"
      },
      {
        "name": "Runtime lookup",
        "detail": "Use mapping editor value mapping function or supported ValueMappingApi getMappedValue('EXT_FIN','COMPANY','US01','S4','BUKRS'); fetch partner parameters through supported PartnerDirectoryService.",
        "state": "BUKRS 5100; route US_FIN"
      },
      {
        "name": "Map and route",
        "detail": "Build canonical payload and select a fixed configured receiver from allowed route keys. Never accept a dynamic arbitrary URL from partner data.",
        "state": "Approved US finance path"
      }
    ],
    "prereq": "Deployed Value Mapping artifact; configured Partner Directory entries and supported APIs; authorized partner identity.",
    "input": "{\n  \"partner\": \"ACME\",\n  \"externalCompany\": \"US01\",\n  \"reference\": \"AC-17\"\n}",
    "output": "{\n  \"partner\": \"ACME\",\n  \"companyCode\": \"5100\",\n  \"reference\": \"AC-17\",\n  \"format\": \"XML\"\n}",
    "fault": "Missing code or unknown partner must trigger explicit rejection or onboarding workflow, not fallback to an unrelated company code.",
    "test": "Test US01 and unknown code; test two partners with distinct formats; verify configuration changes are version-controlled and authorized.",
    "ref": "https://help.sap.com/docs/cloud-integration/sap-cloud-integration/integration-capabilities"
  },
  "19": {
    "title": "Write a CPI Groovy amount normalization script",
    "goal": "Use the Message API, decimal arithmetic and safe validation.",
    "scenario": "A source invoice contains string quantities and prices. CPI must compute line amounts without binary floating point errors.",
    "steps": [
      {
        "name": "Parse",
        "detail": "Read message.getBody(String), parse with groovy.json.JsonSlurper. Reject absent/non-array items and missing qty or price. Keep original invoice ID as property.",
        "state": "2 input lines"
      },
      {
        "name": "Calculate",
        "detail": "Convert qty and price with new BigDecimal(value.toString()); multiply each pair, round with the agreed currency rule, and sum using BigDecimal.ZERO.",
        "state": "37.05 + 10.20 = 47.25"
      },
      {
        "name": "Serialize",
        "detail": "Construct map [invoice: data.invoice, total: total, currency: 'USD'] and setBody(groovy.json.JsonOutput.toJson(result)); set Content-Type application/json.",
        "state": "JSON output total 47.25"
      },
      {
        "name": "Integrate",
        "detail": "Return message from processData(Message message); deploy to non-production and test via sender endpoint. Use message logging sparingly and never log credentials.",
        "state": "MPL correlation INV-19"
      }
    ],
    "prereq": "Groovy script step and sample JSON contract; SAP Message API and approved runtime version.",
    "input": "{\n  \"invoice\": \"INV-19\",\n  \"items\": [\n    {\n      \"qty\": \"3\",\n      \"price\": \"12.35\"\n    },\n    {\n      \"qty\": \"2\",\n      \"price\": \"5.10\"\n    }\n  ]\n}",
    "output": "{\n  \"invoice\": \"INV-19\",\n  \"total\": 47.25,\n  \"currency\": \"USD\"\n}",
    "fault": "Invalid numeric text should fail validation, not become zero. Large payloads need memory-aware processing; use standard mapping where it suffices.",
    "test": "Assert 47.25; try blank items, negative qty according to policy, and malformed JSON. Browser Groovy Studio supports a subset, so validate full script on actual Groovy/CPI.",
    "ref": "https://help.sap.com/docs/cloud-integration/sap-cloud-integration/general-scripting-guidelines"
  },
  "20": {
    "title": "Transform invoice XML with XSLT and XPath",
    "goal": "Apply declarative XML transformation with explicit selection.",
    "scenario": "A source invoice has zero-value informational lines; the target needs only positive-value payable lines.",
    "steps": [
      {
        "name": "XPath",
        "detail": "Select /Invoice/Line[number(Amount) > 0]; extract /Invoice/@id. Validate numbers beforehand so NaN does not silently disappear.",
        "state": "A and C selected"
      },
      {
        "name": "Stylesheet",
        "detail": "Use xsl:template match=\"/\", create Payable reference from Invoice/@id, then xsl:for-each over Invoice/Line[number(Amount) > 0]; emit Item and Amount.",
        "state": "2 payable items"
      },
      {
        "name": "Aggregate",
        "detail": "Compute sum(Invoice/Line[number(Amount) > 0]/Amount) within root template for demonstration. For financial precision use agreed numeric representation/rounding.",
        "state": "Total 40"
      },
      {
        "name": "Deploy",
        "detail": "Attach XSLT resource to mapping step, test output with XML Validator; configure namespace prefixes if source XML changes.",
        "state": "Target XML valid"
      }
    ],
    "prereq": "XSLT Mapping step, supported stylesheet version, input XML schema and namespace definitions.",
    "input": "<Invoice id=\"I20\"><Line><Sku>A</Sku><Amount>25</Amount></Line><Line><Sku>B</Sku><Amount>0</Amount></Line><Line><Sku>C</Sku><Amount>15</Amount></Line></Invoice>",
    "output": "<Payable reference=\"I20\"><Item sku=\"A\">25</Item><Item sku=\"C\">15</Item><Total>40</Total></Payable>",
    "fault": "Default namespaces require explicit namespace prefixes in XPath/XSLT. Untrusted XML and extension functions require secure parser/runtime configuration.",
    "test": "Test all-zero, invalid amount and namespace-qualified input; confirm selection, total and target validation. Use the recipe as a starting point, not a substitute for contract tests.",
    "ref": "https://help.sap.com/docs/cloud-integration/sap-cloud-integration/integration-capabilities"
  },
  "21": {
    "title": "Process a batch with Splitter, Gather and Multicast",
    "goal": "Understand item independence, aggregation and receiver fan-out.",
    "scenario": "A stock batch has three updates; each must yield an individual outcome, then analytics and audit receive a summary.",
    "steps": [
      {
        "name": "Split",
        "detail": "Configure General or Iterating Splitter XPath /Batch/Item according to needed envelope. Preserve batch ID and item ID; start sequentially, then evaluate safe parallelism.",
        "state": "Three item messages A,B,C"
      },
      {
        "name": "Process",
        "detail": "Validate each qty, call mock for valid items. Represent permanent invalid B as controlled per-item result only if partial completion is required; technical failure follows explicit policy.",
        "state": "A OK; B REJECTED; C OK"
      },
      {
        "name": "Gather",
        "detail": "Create compatible result fragments and configure Gather aggregation for their XML format. Derive success/failure counts by ID; do not assume parallel response order.",
        "state": "Accepted=2; rejected=1"
      },
      {
        "name": "Multicast",
        "detail": "If two receivers need summary, use Multicast and separate target calls; design independent failure handling/persistence if reliable independent delivery is required.",
        "state": "Audit + analytics summary copies"
      }
    ],
    "prereq": "XML batch, receiver mock, agreed item rejection contract and aggregation policy.",
    "input": "<Batch id=\"B21\"><Item id=\"A\"><Qty>3</Qty></Item><Item id=\"B\"><Qty>-1</Qty></Item><Item id=\"C\"><Qty>7</Qty></Item></Batch>",
    "output": "{\n  \"batch\": \"B21\",\n  \"results\": [\n    {\n      \"id\": \"A\",\n      \"state\": \"OK\"\n    },\n    {\n      \"id\": \"B\",\n      \"state\": \"REJECTED\"\n    },\n    {\n      \"id\": \"C\",\n      \"state\": \"OK\"\n    }\n  ],\n  \"accepted\": 2,\n  \"rejected\": 1\n}",
    "fault": "Gather is not a distributed transaction. If target A commits but C fails, retry only unresolved items with stable IDs; do not blindly resend whole batch.",
    "test": "Test empty batch, mixed outcomes and out-of-order completion; assert exactly three correlated results and independent fan-out behavior.",
    "ref": "https://help.sap.com/docs/cloud-integration/sap-cloud-integration/integration-capabilities"
  },
  "22": {
    "title": "Recover from a temporary tax-service outage",
    "goal": "Classify business, authentication and transient technical errors.",
    "scenario": "An invoice enrichment service responds 503 temporarily, then becomes available. Business-invalid requests must not be repeatedly retried.",
    "steps": [
      {
        "name": "Validate",
        "detail": "Validate company and amount before enqueue. Missing company returns permanent validation outcome; do not enter transient retry queue.",
        "state": "Valid TAX-22 queued"
      },
      {
        "name": "Invoke",
        "detail": "Consumer calls tax service using bounded timeout. Mock 503 on attempt 1; exception subprocess captures sanitized reason and correlation.",
        "state": "HTTP 503; temporary failure"
      },
      {
        "name": "Retry",
        "detail": "Propagate failure for queue redelivery rather than ending successfully. Configure retry interval/backoff and maximum age or explicit quarantine mechanism supported by runtime.",
        "state": "Attempt 2 returns tax 8"
      },
      {
        "name": "Finalize",
        "detail": "Update status and complete queue message only after defined successful outcome. Alert if retry budget exhausted, preserving safe replay evidence.",
        "state": "Enriched and delivered"
      }
    ],
    "prereq": "Durable retry design (JMS where eligible), error contract, retry budget and operations ownership.",
    "input": "{\n  \"id\": \"TAX-22\",\n  \"company\": \"5100\",\n  \"amount\": 100,\n  \"attempt\": 1\n}",
    "output": "{\n  \"id\": \"TAX-22\",\n  \"tax\": 8,\n  \"gross\": 108,\n  \"attempts\": 2,\n  \"state\": \"COMPLETE\"\n}",
    "fault": "401/403 generally require credential or access remediation, not rapid retry. A timeout after non-idempotent target commit requires reconciliation before replay.",
    "test": "Inject 400, 401, 503 and timeout separately; verify distinct actions and no infinite retry or secret leakage.",
    "ref": "https://help.sap.com/docs/integration-suite/sap-integration-suite/apply-retry-pattern-with-jms-queue"
  },
  "23": {
    "title": "Persist pending shipment acknowledgements",
    "goal": "Use Data Store as temporary persistence, not a general business database.",
    "scenario": "A transport request awaits a callback; pending records must survive independent message exchanges.",
    "steps": [
      {
        "name": "Write",
        "detail": "Before dispatch, write minimal correlation record to data store SHIP_PENDING with entry ID S23, selected visibility and retention. Decide overwrite behavior explicitly.",
        "state": "Entry S23 exists"
      },
      {
        "name": "Dispatch",
        "detail": "Send carrier booking; leave record pending on accepted transport. If request fails ambiguously, retain evidence for reconciliation.",
        "state": "HTTP accepted; S23 pending"
      },
      {
        "name": "Callback",
        "detail": "Authenticate sender, extract S23, use Get operation for exact entry. Validate carrier and state; update external business status from callback.",
        "state": "Booking BK23 confirmed"
      },
      {
        "name": "Cleanup",
        "detail": "Delete pending record only after target status update is confirmed; keep durable business audit in owning system. Use scheduled reconciliation for overdue entries.",
        "state": "Pending entry removed"
      }
    ],
    "prereq": "Data Store Operations availability, agreed retention and access scope, stable reference, callback contract.",
    "input": "{\n  \"shipment\": \"S23\",\n  \"receiver\": \"CARRIER-A\",\n  \"state\": \"PENDING\"\n}",
    "output": "{\n  \"shipment\": \"S23\",\n  \"booking\": \"BK23\",\n  \"state\": \"CONFIRMED\",\n  \"pendingEntry\": \"REMOVED\"\n}",
    "fault": "Deleting at first read can lose recovery evidence if subsequent status update fails. Avoid storing unbounded payloads or secrets; concurrency and expiry need design.",
    "test": "Inspect store after request, after failed callback update and after successful update; verify missing/expired references are quarantined.",
    "ref": "https://help.sap.com/docs/integration-suite/sap-integration-suite/data-store-sender-adapter"
  },
  "24": {
    "title": "Prevent duplicate expense posting after a timeout",
    "goal": "Distinguish middleware duplicate detection from end-to-end idempotency.",
    "scenario": "A client retries an expense after ERP commits but its response is lost.",
    "steps": [
      {
        "name": "Key",
        "detail": "Derive TRAVEL:5100:E24 using unambiguous encoding in actual implementation; validate same key with same business payload fingerprint.",
        "state": "Key and fingerprint captured"
      },
      {
        "name": "Guard",
        "detail": "Use Idempotent Process Call around local delivery process where appropriate; successful processing is recorded by middleware. Maintain target-side duplicate guarantee where supported.",
        "state": "First request not previously completed"
      },
      {
        "name": "Ambiguous commit",
        "detail": "Mock ERP posts document 240001 but response times out. Middleware completion marker alone may not exist; look up by unique external reference or reconcile before retry.",
        "state": "Target document found"
      },
      {
        "name": "Replay",
        "detail": "Return existing outcome for identical request; reject same key with conflicting payload. Mark completion only under confirmed business semantics.",
        "state": "No second posting"
      }
    ],
    "prereq": "Stable business key including source/company/reference; target uniqueness or lookup/reconciliation contract; retained state.",
    "input": "{\n  \"source\": \"TRAVEL\",\n  \"company\": \"5100\",\n  \"expense\": \"E24\",\n  \"amount\": 90\n}",
    "output": "{\n  \"expense\": \"E24\",\n  \"document\": \"240001\",\n  \"duplicateSuppressed\": true\n}",
    "fault": "Exactly-once is an end-to-end property; CPI duplicate checks cannot guarantee ERP did not commit before a lost response. Retention expiry and concurrent messages must be handled.",
    "test": "Send same request twice, concurrent copies and changed amount with same key; simulate timeout after commit and verify one target document.",
    "ref": "https://help.sap.com/docs/integration-suite/sap-integration-suite/quality-of-service-exactly-once"
  },
  "25": {
    "title": "Secure an invoice endpoint with OAuth 2.0",
    "goal": "Separate inbound caller identity, outbound receiver credentials and authorization.",
    "scenario": "A trusted SaaS service submits invoice JSON; CPI calls a separate ERP API using a different technical identity.",
    "steps": [
      {
        "name": "Inbound trust",
        "detail": "Configure supported OAuth client credentials setup for runtime invocation, grant required messaging role/scope and ensure token audience/issuer correct. Do not confuse design user with technical caller.",
        "state": "Client obtains short-lived access token"
      },
      {
        "name": "Endpoint",
        "detail": "Authorize caller to invoke only intended integration; validate input and correlation. Remove Authorization from forwarded headers unless a deliberate propagation design exists.",
        "state": "Inbound request accepted"
      },
      {
        "name": "Outbound",
        "detail": "Maintain separate OAuth2 Client Credentials security material or other approved target auth; configure receiver adapter with alias. Never embed secret in script or externalized URL.",
        "state": "CPI uses ERP-specific token"
      },
      {
        "name": "Operate",
        "detail": "Restrict secret access, rotate credentials with overlap, monitor auth failures. Use TLS and no sensitive token logging.",
        "state": "Target receives authorized request"
      }
    ],
    "prereq": "Approved identity provider/client configuration, Cloud Integration inbound authentication option, receiver auth supported by API.",
    "input": "POST /invoice-demo\nAuthorization: Bearer [short-lived-token]\n{\"reference\":\"SEC25\",\"amount\":100}",
    "output": "{\n  \"reference\": \"SEC25\",\n  \"state\": \"ACCEPTED\",\n  \"credential\": \"ERP alias (not secret)\"\n}",
    "fault": "401 usually concerns missing/invalid authentication; 403 often authorization. Confirm actual API behavior, token issuer/audience, scope and technical user role.",
    "test": "Call with valid, expired, wrong-audience and missing-scope tokens; inspect redacted logs and verify inbound credential is not forwarded.",
    "ref": "https://help.sap.com/docs/cloud-integration/sap-cloud-integration/integration-capabilities"
  },
  "26": {
    "title": "Sign and encrypt an outbound bank file",
    "goal": "Differentiate TLS, SSH host verification, message encryption and signature.",
    "scenario": "A bank requires an encrypted and signed payment file transmitted via SFTP.",
    "steps": [
      {
        "name": "Trust setup",
        "detail": "Import verified bank public encryption key and maintain company signing private key securely; document key IDs, fingerprint, expiry and rotation owner. Use bank-required PGP/CMS format.",
        "state": "Keys verified out of band"
      },
      {
        "name": "Protect payload",
        "detail": "Validate original bytes and apply supported signing/encryption steps in bank-required order (e.g. sign then encrypt). Preserve bytes, do not convert encrypted data to text.",
        "state": "PAY26.xml.pgp (illustrative)"
      },
      {
        "name": "Transmit",
        "detail": "Configure SFTP with approved host fingerprint and authentication alias. Transport protection is separate from file-level crypto.",
        "state": "Bank SFTP receives encrypted file"
      },
      {
        "name": "Verify",
        "detail": "Bank decrypts using its private key and verifies sender signature using company public key; capture agreed delivery/ack evidence.",
        "state": "Signature valid, payment file readable by bank"
      }
    ],
    "prereq": "Bank-approved crypto format/algorithms and trusted exchange of public keys; CPI keystore or PGP security material; SSH host key.",
    "input": "File: PAY26.xml\n<Payment><Id>P26</Id><Amount>500</Amount></Payment>",
    "output": "{\n  \"file\": \"PAY26.xml.pgp\",\n  \"encrypted\": true,\n  \"signatureVerifiedByReceiver\": true,\n  \"transfer\": \"CONFIRMED\"\n}",
    "fault": "Wrong key, expired certificate or host key mismatch must stop delivery. Never disable verification to bypass a failure; confirm rotation via trusted channel.",
    "test": "Use synthetic payment file; verify correct decrypt/signature, altered ciphertext rejection and old/new key overlap under bank-approved test procedure.",
    "ref": "https://help.sap.com/docs/cloud-integration/sap-cloud-integration/integration-capabilities"
  },
  "27": {
    "title": "Scale a product feed without memory spikes",
    "goal": "Measure throughput, concurrency and payload amplification.",
    "scenario": "A nightly feed contains 60,000 products; target allows batches of 500 and up to four simultaneous requests.",
    "steps": [
      {
        "name": "Baseline",
        "detail": "Measure payload bytes, mapping duration, target latency and error rate at 500 records. Avoid logging entire payload or repeated body copies.",
        "state": "120 target batches required"
      },
      {
        "name": "Design",
        "detail": "Page at source or split into bounded batches; use streaming-compatible steps where supported. Keep queues bounded and preserve stable batch IDs.",
        "state": "Batch IDs 001..120"
      },
      {
        "name": "Load test",
        "detail": "Start concurrency 1; increment carefully to 4 only if tenant and target allow. Ideal target-only time = 120/4*2=60 seconds; real runtime includes overhead and tail latency.",
        "state": "Measure actual p95 and backlog"
      },
      {
        "name": "Operate",
        "detail": "Set rate limit/backoff, monitor memory, queue age, throughput and errors. Tune based on evidence rather than hardcoding maximum parallelism.",
        "state": "Illustrative goal: no loss, target within limits"
      }
    ],
    "prereq": "Performance test tenant, target rate limit and batch contract, sample payload generator, baseline monitoring.",
    "input": "{\n  \"records\": 60000,\n  \"batchSize\": 500,\n  \"targetConcurrencyLimit\": 4,\n  \"meanLatencySeconds\": 2\n}",
    "output": "{\n  \"batches\": 120,\n  \"idealTargetSeconds\": 60,\n  \"recordsReconciled\": 60000,\n  \"maxConcurrency\": 4\n}",
    "fault": "Parallel split can exhaust memory or breach API quota; queue delay grows when arrival exceeds processing capacity. Backpressure and pacing are part of design.",
    "test": "Compare concurrency 1,2,4; inject slow target and 429; measure latency, errors, memory indicators and 60,000-record reconciliation. Numbers are modeled, not benchmark results.",
    "ref": "https://help.sap.com/docs/cloud-integration/sap-cloud-integration/integration-capabilities"
  },
  "28": {
    "title": "Investigate a failed invoice using message monitoring",
    "goal": "Link technical traces to business references and recovery actions.",
    "scenario": "Operations receives a complaint that invoice MON-28 was not posted; a failed CPI message exists.",
    "steps": [
      {
        "name": "Locate",
        "detail": "Open Monitor Message Processing; narrow by time, iFlow and correlation or searchable custom header if configured. Capture MPL ID and deployed version.",
        "state": "MPL demo-28; status Failed"
      },
      {
        "name": "Inspect",
        "detail": "Review sanitized error, failing step and receiver status. A 403 on receiver call suggests authorization; correlate ERP logs and credential alias without exposing secrets.",
        "state": "Receiver HTTP 403"
      },
      {
        "name": "Correct",
        "detail": "Ask authorized security owner to validate technical role and endpoint. Use Trace only temporarily in controlled non-production or approved incident procedure because payloads may contain personal data.",
        "state": "Credential permissions corrected"
      },
      {
        "name": "Recover",
        "detail": "Check whether target document exists, classify safe replay, use approved retry/reprocessing mechanism for scenario. Reconcile result and document RCA.",
        "state": "ERP document 280001 confirmed"
      }
    ],
    "prereq": "Monitoring authorization, business reference indexed as approved custom MPL property, source and target access for reconciliation.",
    "input": "{\n  \"reference\": \"MON-28\",\n  \"reported\": \"not posted\",\n  \"time\": \"2026-12-01T10:00:00Z\"\n}",
    "output": "{\n  \"reference\": \"MON-28\",\n  \"rootCause\": \"receiver authorization\",\n  \"recovery\": \"reconciled and replayed\",\n  \"document\": \"280001\"\n}",
    "fault": "Completed MPL can still represent a business rejection or async acceptance. Do not use green monitor status as sole evidence of accounting success.",
    "test": "Find synthetic failed message, record MPL and target evidence, verify no duplicate after replay; create alert/runbook entry for repeat 403s.",
    "ref": "https://help.sap.com/docs/cloud-integration/sap-cloud-integration/message-processing-logs"
  },
  "29": {
    "title": "Promote a versioned integration from DEV to QA",
    "goal": "Separate transported artifacts from environment-specific configuration.",
    "scenario": "A new invoice iFlow version changes field mapping and needs QA signoff without copying DEV credentials.",
    "steps": [
      {
        "name": "Prepare",
        "detail": "Save artifact version and review mapping diff, script resources, dependent value mappings and configuration parameters. Record change ticket and tested version.",
        "state": "Release 1.3.0 approved for export"
      },
      {
        "name": "Transport",
        "detail": "Use configured transport option for supported package content; send through approved route and import in QA. Confirm dependency and version coverage.",
        "state": "QA artifact imported"
      },
      {
        "name": "Configure",
        "detail": "Set externalized receiver URL, location ID and other target-specific parameters; maintain security material in QA independently. Validate aliases and authorizations.",
        "state": "QA host + QA credential alias"
      },
      {
        "name": "Deploy",
        "detail": "Deploy imported artifact, check started state, run smoke and regression tests. Capture release evidence; rollback plan includes previous version/config and in-flight message handling.",
        "state": "QA version 1.3.0 tested"
      }
    ],
    "prereq": "Approved transport mechanism such as SAP Cloud Transport Management with required configuration, route and permissions; QA runtime and credential aliases.",
    "input": "{\n  \"package\": \"FIN_INTEGRATION\",\n  \"artifact\": \"Invoice_In\",\n  \"version\": \"1.3.0\",\n  \"source\": \"DEV\",\n  \"target\": \"QA\"\n}",
    "output": "{\n  \"artifact\": \"Invoice_In\",\n  \"version\": \"1.3.0\",\n  \"environment\": \"QA\",\n  \"smoke\": \"PASS\",\n  \"approval\": \"pending release board\"\n}",
    "fault": "Successful import does not mean deployed or configured. Do not hardcode DEV endpoint or move plaintext secrets in transport files.",
    "test": "Verify QA calls only QA backend; compare version and configuration; test rollback in QA including queue/backlog implications.",
    "ref": "https://help.sap.com/docs/integration-suite/sap-integration-suite/capabilities"
  },
  "30": {
    "title": "Cut over a nightly payment interface",
    "goal": "Turn technical testing into a release decision with reconciliation.",
    "scenario": "Finance replaces an old nightly file integration with CPI and must prevent duplicate bank deliveries during switch-over.",
    "steps": [
      {
        "name": "Before go-live",
        "detail": "Validate credentials, host key, directories, sender filters, schedule, alerting and transport. Test XML bytes, filename and bank acknowledgement using synthetic file.",
        "state": "Readiness checklist signed"
      },
      {
        "name": "Freeze",
        "detail": "Stop legacy scheduler, reconcile final successful file and outstanding deliveries; record watermark PAY-100. Ensure no two active senders can pick the same file.",
        "state": "Legacy stopped; zero unresolved deliveries or approved exception list"
      },
      {
        "name": "Activate",
        "detail": "Deploy/enable CPI schedule; release PAY-101, inspect byte count, checksum and bank receipt. Reconcile 3 payments and 1250 in authorized business evidence.",
        "state": "PAY-101 delivered once"
      },
      {
        "name": "Go/no-go",
        "detail": "Confirm archive and monitoring, record owner signoff. Rollback disables CPI before restarting legacy, with reconciled delivery ledger and adjusted watermark.",
        "state": "Cutover signed"
      }
    ],
    "prereq": "Approved cutover plan, bank test environment, operational ownership, freeze window and rollback approval.",
    "input": "{\n  \"lastLegacyFile\": \"PAY-100.xml\",\n  \"firstCpiFile\": \"PAY-101.xml\",\n  \"expectedPayments\": 3,\n  \"expectedTotal\": 1250\n}",
    "output": "{\n  \"file\": \"PAY-101.xml\",\n  \"count\": 3,\n  \"total\": 1250,\n  \"delivery\": \"CONFIRMED\",\n  \"legacy\": \"DISABLED\"\n}",
    "fault": "Archive failure is not bank delivery failure; do not restart legacy and resend already accepted payments. Use controlled recovery and bank confirmation.",
    "test": "Dry-run success, network outage, archive failure and rollback; verify the agreed watermark and exactly one sender active.",
    "ref": "https://help.sap.com/docs/integration-suite/sap-integration-suite/capabilities"
  },
  "31": {
    "title": "Publish a governed stock API",
    "goal": "Design API proxy, product, policies and backend isolation.",
    "scenario": "A partner needs stock availability without direct access to the CPI endpoint or uncontrolled traffic.",
    "steps": [
      {
        "name": "Proxy",
        "detail": "Create API provider/target configuration and proxy base path /v1/stock with approved route to backend; configure secure target authentication.",
        "state": "Proxy deployed in test environment"
      },
      {
        "name": "Policies",
        "detail": "Configure authentication verification supported by identity model, authorization, quota for agreed consumer and spike protection where needed. Strip sensitive inbound headers.",
        "state": "Illustrative limit 10 calls/min per client"
      },
      {
        "name": "Consumer access",
        "detail": "Expose API through approved product/catalog and subscription workflow as applicable; distribute client configuration without sharing backend credentials.",
        "state": "Partner client granted stock read"
      },
      {
        "name": "Observe",
        "detail": "Invoke proxy and inspect API analytics plus CPI MPL correlation; normalize errors and ensure backend endpoint independently protected.",
        "state": "Call 7 succeeds; call beyond configured quota rejected"
      }
    ],
    "prereq": "API Management capability, backend CPI service, identity provider, authorized consumer and target auth configuration.",
    "input": "GET /v1/stock/MAT31?plant=1000\nAuthorization: Bearer [token]",
    "output": "HTTP 200\n{\"material\":\"MAT31\",\"plant\":\"1000\",\"available\":12}",
    "fault": "A proxy quota does not secure an otherwise publicly accessible backend. Unauthorized clients must be blocked at both applicable boundaries.",
    "test": "Valid token, missing token, wrong permission and quota breach; confirm backend not invoked for rejected requests and verify actual quota policy behavior.",
    "ref": "https://help.sap.com/docs/integration-suite/isuite-integrations-and-apis/api-management"
  },
  "32": {
    "title": "Fan out a sales-order event to finance and analytics",
    "goal": "Design topic subscriptions, queues, acknowledgements and duplicate-safe consumers.",
    "scenario": "A sales order event must trigger two independent downstream updates; analytics may be offline without stopping finance.",
    "steps": [
      {
        "name": "Publish",
        "detail": "Configure authorized event producer to publish stable event ID to illustrative topic orders/created. Broker acceptance confirms receipt, not processing.",
        "state": "EV32 accepted by broker"
      },
      {
        "name": "Subscribe",
        "detail": "Create Q.FIN and Q.ANALYTICS with matching topic subscriptions, according to broker naming and wildcard rules. Grant independent consume rights.",
        "state": "1 event copy per queue"
      },
      {
        "name": "Consume",
        "detail": "Finance maps and commits once using event ID or business version; acknowledge after successful processing per client/adapter behavior. Analytics offline retains its copy within configured limits.",
        "state": "Finance done; analytics backlog 1"
      },
      {
        "name": "Recover",
        "detail": "Reconnect analytics and process queued event; handle redelivery with duplicate controls. Monitor queue depth, age and expiry.",
        "state": "Both queues drained"
      }
    ],
    "prereq": "Event Mesh service/capability and broker protocol supported by producer/consumers; namespace and permissions; queue retention plan.",
    "input": "{\n  \"id\": \"EV32\",\n  \"type\": \"OrderCreated\",\n  \"source\": \"Sales\",\n  \"data\": {\n    \"order\": \"SO32\",\n    \"amount\": 300\n  }\n}",
    "output": "{\n  \"event\": \"EV32\",\n  \"finance\": \"COMPLETE\",\n  \"analytics\": \"COMPLETE\",\n  \"copiesProcessed\": 2\n}",
    "fault": "One shared queue with competing consumers is load balancing, not independent fan-out. Ordering and exactly-once delivery are not automatic across subscribers.",
    "test": "Disconnect analytics, publish event, confirm finance completes; reconnect, replay event and verify each consumer updates once.",
    "ref": "https://help.sap.com/docs/integration-suite/sap-integration-suite/capabilities"
  },
  "33": {
    "title": "Migrate a purchase-order EDI interface from PI/PO",
    "goal": "Combine migration assessment, partner agreement and EDI mapping.",
    "scenario": "A retailer sends EDIFACT ORDERS messages through a legacy PI/PO interface; the target is SAP Integration Suite.",
    "steps": [
      {
        "name": "Assess",
        "detail": "Inventory sender/receiver channels, mappings, custom Java modules, QoS and dependencies. Use Migration Assessment to classify reuse/conversion/manual redesign; review gaps yourself.",
        "state": "One interface; custom module requires redesign"
      },
      {
        "name": "Model partner",
        "detail": "Use Integration Advisor message implementation/mapping guidelines if appropriate; configure Trading Partner Management profile/agreement and supported interchange processing. Verify identifiers, syntax and acknowledgement requirements.",
        "state": "Retailer A, ORDERS D96A"
      },
      {
        "name": "Convert",
        "detail": "Parse/validate full EDI interchange, map order PO33 material MAT33 qty 4 into target ERP contract; replace legacy custom logic with supported patterns.",
        "state": "Canonical order PO33"
      },
      {
        "name": "Validate and migrate",
        "detail": "Generate required technical/functional acknowledgements per agreement; compare golden outputs with PI/PO, then cut over with no dual delivery.",
        "state": "Partner and ERP test accepted"
      }
    ],
    "prereq": "Legacy interface inventory and artifacts, Migration Assessment access, supported B2B components and partner test agreement.",
    "input": "UNH+1+ORDERS:D:96A:UN'\nBGM+220+PO33+9'\nLIN+1++MAT33:IN'\nQTY+21:4'\n(sample fragment, not full EDI interchange)",
    "output": "{\n  \"partner\": \"Retailer-A\",\n  \"order\": \"PO33\",\n  \"items\": [\n    {\n      \"sku\": \"MAT33\",\n      \"qty\": 4\n    }\n  ],\n  \"state\": \"ACCEPTED\"\n}",
    "fault": "Automated migration cannot guarantee custom adapter modules or semantic QoS equivalence. A syntactically valid EDI message may still fail business validation.",
    "test": "Replay valid and invalid full interchange, duplicate control number and missing mandatory segment; compare acknowledgements and target records with baseline.",
    "ref": "https://help.sap.com/docs/integration-suite/sap-integration-suite/capabilities"
  },
  "34": {
    "title": "Post or park a supplier invoice in S/4HANA",
    "goal": "Map external invoice data to a released API and reconcile business outcomes.",
    "scenario": "An AP automation platform sends an MM supplier invoice with one purchase-order line; business process determines park versus post.",
    "steps": [
      {
        "name": "Receive and validate",
        "detail": "HTTPS sender validates mandatory fields, reference uniqueness, allowed mode, decimal totals and contract. ERP owns posting-period/tax/accounting rules.",
        "state": "100 + 10 = 110"
      },
      {
        "name": "Map",
        "detail": "Map to released service header fields such as CompanyCode, InvoicingParty, DocumentCurrency, InvoiceGrossAmount and supplier reference; map PO item and tax structures according to metadata and API contract. Do not assume generic mode field exists.",
        "state": "API request for company 5100, gross 110"
      },
      {
        "name": "Invoke",
        "detail": "Use OData V2 receiver create/action supported by selected release; configure auth and CSRF handling as required. Park/post semantics depend on exposed service operations and configuration.",
        "state": "Mock create returns invoice 5100000034, year 2026"
      },
      {
        "name": "Reconcile",
        "detail": "Persist source reference, supplier invoice key, fiscal year and verified business state. On ambiguous timeout query by agreed unique reference or reconcile with ERP before retry.",
        "state": "One verified posted invoice"
      }
    ],
    "prereq": "Released API_SUPPLIERINVOICE_PROCESS_SRV where available, metadata and API documentation for exact create/action support; configured supplier, PO, tax and company in test ERP.",
    "input": "{\n  \"reference\": \"AP-34\",\n  \"company\": \"5100\",\n  \"supplier\": \"0000100001\",\n  \"currency\": \"USD\",\n  \"gross\": 110,\n  \"po\": \"4500000034\",\n  \"poItem\": \"00010\",\n  \"net\": 100,\n  \"tax\": 10,\n  \"mode\": \"POST\"\n}",
    "output": "{\n  \"reference\": \"AP-34\",\n  \"supplierInvoice\": \"5100000034\",\n  \"fiscalYear\": \"2026\",\n  \"state\": \"POSTED\"\n}",
    "fault": "A successful HTTP response does not automatically prove posted rather than parked state. Validate business status; handle blocked/duplicate invoices and one-time vendor/bank details per actual ERP contract.",
    "test": "Run valid PO invoice, tax mismatch, unsupported mode, closed period and timeout after commit in QA; verify ERP document state and no duplicate. All identifiers are synthetic.",
    "ref": "https://api.sap.com/"
  },
  "35": {
    "title": "Post bulk journal entries and process confirmations",
    "goal": "Correlate asynchronous SOAP messages at bulk and item levels.",
    "scenario": "A finance feeder submits two balanced journal entries; ERP returns a later business confirmation, possibly mixed success.",
    "steps": [
      {
        "name": "Prepare",
        "detail": "Validate company, currency and balancing per journal; generate stable message-header IDs and per-entry reference. Persist correlation before mapping to exact SOAP schema.",
        "state": "2 balanced entries; BULK-35"
      },
      {
        "name": "Submit",
        "detail": "Configure SOAP receiver binding/address and credential; send bulk async request. Transport acknowledgement establishes receipt only; both entries remain pending.",
        "state": "Accepted; A/B PENDING"
      },
      {
        "name": "Confirm",
        "detail": "Configure ERP outbound confirmation to authenticated CPI SOAP sender; map response log items and accounting document fields from actual WSDL. Example A posts, B rejected for closed period.",
        "state": "A document 350001; B business rejection"
      },
      {
        "name": "Reconcile",
        "detail": "Update status per entry, not entire batch; duplicate confirmation must be harmless. Investigate unknown references; correct and resubmit rejected B only under approved process.",
        "state": "1 posted; 1 rejected"
      }
    ],
    "prereq": "Actual Journal Entry Bulk Creation async inbound and confirmation outbound WSDLs for S/4 release, endpoint configuration (communication arrangement or SOAMANAGER as applicable), authenticated CPI callback.",
    "input": "{\n  \"bulkId\": \"BULK-35\",\n  \"entries\": [\n    {\n      \"ref\": \"JE35-A\",\n      \"debit\": 100,\n      \"credit\": 100\n    },\n    {\n      \"ref\": \"JE35-B\",\n      \"debit\": 75,\n      \"credit\": 75\n    }\n  ]\n}",
    "output": "{\n  \"bulkId\": \"BULK-35\",\n  \"entries\": [\n    {\n      \"ref\": \"JE35-A\",\n      \"state\": \"POSTED\",\n      \"document\": \"350001\"\n    },\n    {\n      \"ref\": \"JE35-B\",\n      \"state\": \"REJECTED\",\n      \"reason\": \"Closed period\"\n    }\n  ]\n}",
    "fault": "A missing callback may mean outbound logical port/communication setup, credentials, network or processing delay; check ERP SOAP monitoring and CPI independently before resend.",
    "test": "Test success, partial reject, duplicate confirmation, unknown ID and delayed callback; compare individual ERP documents and source status.",
    "ref": "https://api.sap.com/"
  },
  "36": {
    "title": "Deliver an F110 payment file and archive AL11 safely",
    "goal": "Preserve binary bytes and separate delivery from archive state.",
    "scenario": "ERP generates a payment XML in an application-server directory. CPI reads through an authorized file service, delivers to bank SFTP and archives after confirmation.",
    "steps": [
      {
        "name": "Discover",
        "detail": "Timer flow queries authorized file service for ready files only; limit files per run, avoid overlapping processing and temporary files. CPI does not directly access AL11 as a local filesystem.",
        "state": "PAY_5100_36.xml selected"
      },
      {
        "name": "Read and validate",
        "detail": "Retrieve raw bytes via binary-safe service; check HTTP status, nonempty body, expected length/hash, XML well-formedness and actual bank XSD; preserve original bytes for delivery.",
        "state": "Original file validated"
      },
      {
        "name": "Deliver",
        "detail": "Send via SFTP receiver to approved bank directory using agreed temporary filename/rename strategy if supported. Persist file ID/digest and receipt or agreed delivery evidence.",
        "state": "Bank transfer confirmed; business settlement not yet known"
      },
      {
        "name": "Archive",
        "detail": "Call controlled archive action only after confirmed delivery; record archived state. On archive error retain delivery ledger, retry archive only after reconciliation.",
        "state": "Delivered → archived"
      }
    ],
    "prereq": "Configured F110/PMW format, controlled custom AL11 file-list/read/archive API, supported CPI adapter and SSH keys, bank-approved payment schema and naming.",
    "input": "File: PAY_5100_36.xml\n<Payment><Run>R36</Run><Amount currency=\"USD\">1250.00</Amount></Payment>\n(simplified XML, not pain.001 bank schema)",
    "output": "{\n  \"file\": \"PAY_5100_36.xml\",\n  \"run\": \"R36\",\n  \"delivery\": \"CONFIRMED\",\n  \"archive\": \"COMPLETE\",\n  \"settlement\": \"NOT_VERIFIED\"\n}",
    "fault": "Truncated XML, HTTP error payload or unexpected encoding must stop transmission. Archive failure after delivery must not trigger duplicate bank file submission.",
    "test": "Compare original and delivered hashes; simulate partial read, SFTP outage, duplicate file and archive failure; verify one bank delivery and recoverable archive state.",
    "ref": "https://help.sap.com/docs/integration-suite/sap-integration-suite/capabilities"
  },
  "37": {
    "title": "Distribute consolidated remittance advice PDFs",
    "goal": "Group by approved payee rule and protect document delivery.",
    "scenario": "An ERP payment run pays two vendors through one authorized alternate payee; finance needs a single consolidated advice for that payee.",
    "steps": [
      {
        "name": "Group",
        "detail": "In owning ERP process derive effective payee per approved rule (example alternate, then permitted, then vendor). Include company, currency and payment grouping boundaries; validate permitted-payee authority.",
        "state": "P7=350; V3=75"
      },
      {
        "name": "Render",
        "detail": "Generate one advice per valid group using Adobe form; capture form ID, payment reference and byte length. CPI normally transports PDF, not reimplements ERP forms.",
        "state": "PDF P7 and PDF V3"
      },
      {
        "name": "Deliver",
        "detail": "Read binary PDF via controlled service; check nonempty valid PDF contract, approved recipient/channel and attachment MIME application/pdf. Prevent cross-payee leakage.",
        "state": "2 authorized recipients"
      },
      {
        "name": "Reconcile",
        "detail": "Track per-document delivery and archive states separately; retry only incomplete action. Mask recipients in logs and respect retention policy.",
        "state": "2 advice PDFs delivered and archived"
      }
    ],
    "prereq": "Approved payment/payee grouping and recipient determination rules, ERP Adobe form rendering, CPI binary interface and authorized email/SFTP channel.",
    "input": "{\n  \"run\": \"R37\",\n  \"items\": [\n    {\n      \"vendor\": \"V1\",\n      \"alternativePayee\": \"P7\",\n      \"amount\": 100\n    },\n    {\n      \"vendor\": \"V2\",\n      \"permittedPayee\": \"P7\",\n      \"amount\": 250\n    },\n    {\n      \"vendor\": \"V3\",\n      \"amount\": 75\n    }\n  ],\n  \"currency\": \"USD\"\n}",
    "output": "{\n  \"run\": \"R37\",\n  \"documents\": [\n    {\n      \"payee\": \"P7\",\n      \"total\": 350,\n      \"items\": 2\n    },\n    {\n      \"payee\": \"V3\",\n      \"total\": 75,\n      \"items\": 1\n    }\n  ],\n  \"delivered\": 2\n}",
    "fault": "Missing recipient, incorrect payee grouping or corrupt PDF must be quarantined; do not substitute another vendor email. Archive failure does not justify re-emailing an already delivered advice.",
    "test": "Test shared alternate/payee, independent vendor, missing email and corrupt bytes; compare grouping totals 425 and PDF count 2; verify no unauthorized recipient.",
    "ref": "https://help.sap.com/docs/integration-suite/sap-integration-suite/capabilities"
  },
  "38": {
    "title": "Replicate Business Partner updates without overwriting bank data",
    "goal": "Use delta-aware master-data mapping and field ownership.",
    "scenario": "CRM updates a business partner address; ERP already holds bank details owned by finance and must retain them.",
    "steps": [
      {
        "name": "Identify",
        "detail": "Resolve stable external ID to ERP BP key using approved key mapping. Verify source owns changed address fields and event version is newer than applied version.",
        "state": "BP 1000038; version 2 > 1"
      },
      {
        "name": "Read current",
        "detail": "Read required BP/address entity and existing keys/ETag if API supports optimistic concurrency. Do not read or log bank details unnecessarily.",
        "state": "Existing address ID A1"
      },
      {
        "name": "Patch",
        "detail": "Map only authorized changed fields to correct address entity and key; use supported PATCH/MERGE operation per API. Do not send empty bank collection or replace full aggregate.",
        "state": "City=Pune; PostalCode=411001"
      },
      {
        "name": "Verify",
        "detail": "Confirm update via target response/read and record version; duplicate or older event ignored. Route conflicts for stewardship.",
        "state": "Address updated; bank data untouched"
      }
    ],
    "prereq": "Released BP API (e.g. API_BUSINESS_PARTNER where available), key mapping, data ownership matrix, approved read/change roles, actual entity metadata.",
    "input": "{\n  \"eventId\": \"BP38-2\",\n  \"externalId\": \"CRM-38\",\n  \"version\": 2,\n  \"changed\": {\n    \"City\": \"Pune\",\n    \"PostalCode\": \"411001\"\n  }\n}",
    "output": "{\n  \"externalId\": \"CRM-38\",\n  \"bp\": \"1000038\",\n  \"version\": 2,\n  \"addressUpdated\": true,\n  \"bankFieldsChanged\": false\n}",
    "fault": "Blank source fields may mean omitted, cleared or unknown depending on contract. Distinguish deletion intent from omission; never overwrite unrelated bank records as a side effect.",
    "test": "Replay version 2, stale version 1, unknown BP and conflicting address update; verify only allowed fields change and bank records remain unchanged.",
    "ref": "https://api.sap.com/"
  },
  "39": {
    "title": "Design a resilient finance integration landscape",
    "goal": "Synthesize interface contracts, runtime topology and operating model.",
    "scenario": "An enterprise needs real-time stock queries, async supplier invoices, journal confirmations and nightly bank files with distinct SLAs.",
    "steps": [
      {
        "name": "Classify",
        "detail": "Stock is synchronous read; invoice durable async; journal async SOAP with correlation; bank file batch with explicit transfer/archive states. Record business versus transport success definitions.",
        "state": "4 integration patterns selected"
      },
      {
        "name": "Design topology",
        "detail": "API gateway where external governance is required; CPI orchestration, JMS for eligible buffered workloads, Cloud Connector for private targets and Event Mesh only for true event fan-out.",
        "state": "Distinct flows and trust boundaries"
      },
      {
        "name": "Define resilience",
        "detail": "Set stable business keys, timeout/retry budgets, reconciliation and quarantine ownership. Size queues from outage arrival volume; define retention and security controls. Avoid promising exactly-once without target contract.",
        "state": "Failure matrix and recovery runbooks"
      },
      {
        "name": "Operationalize",
        "detail": "Separate DEV/QA/PRD, approved transports and externalized config; monitor technical/business status and perform load, security, failover and cutover rehearsals.",
        "state": "Architecture decision record and acceptance gates"
      }
    ],
    "prereq": "Business owner workshops, interface inventory, target API contracts, security requirements, volumes and recovery objectives.",
    "input": "{\n  \"stock\": {\n    \"response\": \"sync\",\n    \"p95ms\": 1500\n  },\n  \"invoice\": {\n    \"response\": \"async\",\n    \"outageToleranceMinutes\": 60\n  },\n  \"journal\": {\n    \"confirmation\": true\n  },\n  \"bank\": {\n    \"schedule\": \"nightly\",\n    \"duplicateTolerance\": 0\n  }\n}",
    "output": "{\n  \"stock\": \"sync HTTPS/OData\",\n  \"invoice\": \"durable queue + ERP reconciliation\",\n  \"journal\": \"SOAP callback + per-entry status\",\n  \"bank\": \"binary SFTP + delivery ledger\",\n  \"status\": \"design review ready\"\n}",
    "fault": "One universal iFlow or retry pattern cannot meet all four contracts. A stock query timeout, invoice ambiguous commit and bank archive failure demand different recovery actions.",
    "test": "Review each SLA and failure mode with business, security and operations; run scenario labs and test target-side reconciliation before approval.",
    "ref": "https://help.sap.com/docs/integration-suite/sap-integration-suite/capabilities"
  }
};
