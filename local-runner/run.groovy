import groovy.json.JsonSlurper
import groovy.json.JsonOutput
// Minimal mock, NOT the SAP runtime. User script is trusted local JVM code.
def input = new JsonSlurper().parse(new File(args[0]))
def loader = new GroovyClassLoader(this.class.classLoader)
def msgClass = loader.parseClass('''
package com.sap.gateway.ip.core.customdev.util
class Message {
    Object body
    Map headers = [:]
    Map properties = [:]
    Object getBody() { body }
    Object getBody(Class type) { type == String ? body?.toString() : type.cast(body) }
    void setBody(Object v) { body = v }
    Object getHeader(String key, Class type) { def v = headers[key]; v == null ? null : (type == String ? v.toString() : type.cast(v)) }
    void setHeader(String key, Object value) { headers[key] = value }
    Map getHeaders() { headers }
    void setHeaders(Map v) { headers = v }
    Object getProperty(String key) { properties[key] }
    void setProperty(String key, Object value) { properties[key] = value }
    Map getProperties() { properties }
    void setProperties(Map v) { properties = v }
}
''')
def message = msgClass.newInstance()
message.setBody(input.body)
message.setHeaders(input.headers ?: [:])
message.setProperties(input.properties ?: [:])
def shell = new GroovyShell(loader, new Binding([message:message]))
def script = shell.parse(input.script as String)
def returned
if (script.metaClass.respondsTo(script, 'processData', message)) {
    returned = script.invokeMethod('processData', message)
} else {
    returned = script.run()
}
if (msgClass.isInstance(returned)) message = returned
def result = [body: message.getBody() instanceof String ? message.getBody() : JsonOutput.toJson(message.getBody()), headers:message.getHeaders(), properties:message.getProperties()]
new File(args[1]).setText(JsonOutput.toJson(result), 'UTF-8')
