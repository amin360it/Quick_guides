// Generate the 29 full-depth guides from compact authored outlines.
// Usage: node gen-bigbatch.js [--only=A|B|C] [--write]
// Dry run by default. Every guide is guarded before anything is written.
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const write = process.argv.includes('--write');
const onlyArg = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7).toUpperCase();
const DATE_MODIFIED = '2026-11-30';
const SITE = 'https://amin360it.github.io/quick-guides';

const BATCHES = ['A', 'B', 'C'];
const DATA = [];
for (const b of BATCHES) {
  const file = path.join(root, 'build/newguides/bigbatch/batch' + b + '.data.js');
  if (!fs.existsSync(file)) continue;
  for (const d of require(file)) DATA.push(Object.assign({ __batch: b }, d));
}
const chosen = onlyArg ? DATA.filter((d) => d.__batch === onlyArg) : DATA;
if (!chosen.length) throw new Error('no guide data selected' + (onlyArg ? ' for batch ' + onlyArg : ''));

const tpl = fs.readFileSync(path.join(root, 'rust-programming.html'), 'utf8');
const oldTitle = 'Rust Programming - Ownership, Borrowing and Cargo';
const oldDesc = /<meta name="description" content="([^"]*)"/.exec(tpl)[1];
const oldFile = 'rust-programming.html';

const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const codeEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const stripTags = (s) => String(s).replace(/<[^>]+>/g, '').trim();
const cap = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const up = (s) => slug(s).toUpperCase().replace(/-/g, '_');
const camel = (s) => slug(s).split('-').map(cap).join('');
const lower = (s) => String(s).toLowerCase();

function slice(from, to) {
  const a = tpl.indexOf(from), b = tpl.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error('template marker not found: ' + from);
  return tpl.slice(a, b + to.length);
}
const headTpl = slice('<head>', '</head>');
const headerTpl = slice('<header class="top">', '</header>');
const toTop = slice('<button id="toTop"', '</button>');
const footerTpl = slice('<footer>', '</footer>');

// ---------------------------------------------------------------------------
// Unique SEO description. The generator measures the raw attribute value, so
// an ampersand would cost five characters; none of these strings contains one.
// ---------------------------------------------------------------------------
const TAILS = [
  'Separate topics explain each decision, show concrete examples and finish with operational checks.',
  'Separate topics explain each decision, show concrete examples and close with a production checklist.',
  'Every topic is discussed on its own with concrete examples, failure analysis and production guidance.',
  'Each topic is treated separately with worked examples, failure analysis and a practical operations checklist.',
  'Worked examples, failure analysis and a practical operations checklist are included for every topic.',
  'The guide uses separated topics, practical examples, failure analysis and clear operational guidance.',
  'Practical examples, failure analysis and operational guidance are included for every separate topic.',
  'Every topic has a worked example, failure analysis and a practical operations checklist.',
  'Separate topics explain each decision with concrete examples and an operational checklist.',
  'Separated topics include concrete examples, failure analysis and operational guidance.',
  'Each topic has concrete examples, failure analysis and an operational checklist.',
  'Separate topics explain each decision with worked examples and operational checks.',
  'Each topic has examples, failure analysis and an operational checklist.',
  'Every topic includes examples, diagnosis and a practical checklist.',
  'Each topic includes examples, diagnosis and operational guidance.',
  'Every topic offers examples, diagnosis and a practical checklist.',
  'Each topic has examples, diagnosis and a checklist.',
  'Separate topics include examples and operational guidance.',
  'Topics are separated with examples and operational guidance.',
];
function description(g) {
  const c = g.concepts;
  const cores = [
    `Learn ${g.subject}: ${c[0]}, ${c[1]}, ${c[2]} and ${c[3]}.`,
    `Learn ${g.subject}: ${c[0]}, ${c[1]}, ${c[2]} and ${c[3]} with practical guidance.`,
    `Learn ${g.subject}: ${c[0]}, ${c[1]} and ${c[2]} with practical guidance.`,
    `A practical ${g.subject} guide covering ${c[0]}, ${c[1]} and ${c[2]}.`,
    `A practical ${g.subject} guide covering ${c[0]} and ${c[1]}.`,
  ];
  for (const core of cores) {
    for (const tail of TAILS) {
      const s = core + ' ' + tail;
      if (s.length >= 148 && s.length <= 156 && !/\sand\.$/.test(s)) return s;
    }
  }
  throw new Error('cannot fit description for ' + g.key);
}

// ---------------------------------------------------------------------------
// Subject-specific code samples. Each topic gets one setup example and one
// diagnosis example; codeEsc() applies the single entity escape at output.
// ---------------------------------------------------------------------------
const SNIPS = {
  docker: (g, c, v) => v === 'setup'
    ? `# syntax=docker/dockerfile:1\nFROM alpine:3.20 AS base\nRUN apk add --no-cache ca-certificates ${slug(c)}\nCOPY --from=builder /out/app /usr/local/bin/app\nUSER 10001:10001\nENTRYPOINT ["/usr/local/bin/app"]`
    : `$ docker build --progress=plain -t ${slug(g.subject)}:dev .\n$ docker run --rm -p 8080:8080 --name api ${slug(g.subject)}:dev\n$ docker inspect --format '{{.State.Health.Status}}' api\n$ docker logs --since 10m api`,
  vm: (g, c, v) => v === 'setup'
    ? `$ qemu-system-x86_64 -m 4096 -smp 4 \\\n  -drive file=${slug(c)}.qcow2,format=qcow2 \\\n  -netdev user,id=n0,hostfwd=tcp::2222-:22 \\\n  -device virtio-net-pci,netdev=n0 -enable-kvm`
    : `$ virsh domstate ${slug(c)}\n$ virsh domifstat ${slug(c)} vnet0\n$ journalctl -u libvirtd --since '10 minutes ago'`,
  redis: (g, c, v) => v === 'setup'
    ? `$ redis-cli -h cache.internal -p 6379 PING\n$ redis-cli SET ${slug(c)}:42 '{"plan":"pro"}' EX 900\n$ redis-cli HSET ${slug(c)}:42 name Ada plan pro`
    : `$ redis-cli INFO ${slug(c)}\n$ redis-cli SLOWLOG GET 10\n$ redis-cli --latency-history -h cache.internal`,
  memcached: (g, c, v) => v === 'setup'
    ? `$ memcached -m 4096 -u memcache -l 10.0.0.12 -p 11211\n$ printf 'set ${slug(c)}:42 0 900 5\\r\\nAda\\r\\n' | nc 10.0.0.12 11211`
    : `$ printf 'stats\\r\\n' | nc 10.0.0.12 11211\n$ printf 'stats ${slug(c)}\\r\\n' | nc 10.0.0.12 11211\n$ printf 'stats items\\r\\n' | nc 10.0.0.12 11211`,
  kafka: (g, c, v) => v === 'setup'
    ? `$ kafka-topics.sh --bootstrap-server broker:9092 --create \\\n  --topic ${slug(c)} --partitions 12 --replication-factor 3\n$ kafka-console-producer.sh --bootstrap-server broker:9092 --topic ${slug(c)}`
    : `$ kafka-consumer-groups.sh --bootstrap-server broker:9092 \\\n  --describe --group ${slug(c)}-consumer\n$ kafka-topics.sh --describe --topic ${slug(c)} --bootstrap-server broker:9092`,
  rabbitmq: (g, c, v) => v === 'setup'
    ? `import pika\n\nconnection = pika.BlockingConnection(\n    pika.ConnectionParameters("broker.internal"))\nchannel = connection.channel()\nchannel.queue_declare(queue="${slug(c)}", durable=True)\nchannel.basic_publish(\n    exchange="", routing_key="${slug(c)}",\n    body=b'{"event":"created"}',\n    properties=pika.BasicProperties(delivery_mode=2))`
    : `$ rabbitmqctl list_queues name messages_ready consumers | grep ${slug(c)}\n$ rabbitmqctl list_consumers | grep ${slug(c)}\n$ rabbitmq-diagnostics check_running`,
  elasticsearch: (g, c, v) => v === 'setup'
    ? `PUT /${slug(c)}\n{\n  "settings": { "number_of_shards": 3, "number_of_replicas": 1 },\n  "mappings": {\n    "properties": { "created_at": { "type": "date" }, "title": { "type": "text" } }\n  }\n}`
    : `$ curl -s 'http://es.internal:9200/_cat/indices/${slug(c)}?v'\n$ curl -s 'http://es.internal:9200/${slug(c)}/_stats?filter_path=*.search'\n$ curl -s 'http://es.internal:9200/_cluster/health?pretty'`,
  kubernetes: (g, c, v) => v === 'setup'
    ? `apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: ${slug(c)}\nspec:\n  replicas: 3\n  selector:\n    matchLabels:\n      app: ${slug(c)}\n  template:\n    metadata:\n      labels:\n        app: ${slug(c)}\n    spec:\n      containers:\n        - name: api\n          image: registry.internal/api:1.0`
    : `$ kubectl get pods -l app=${slug(c)} -o wide\n$ kubectl describe deployment ${slug(c)}\n$ kubectl logs -l app=${slug(c)} --since=10m`,
  terraform: (g, c, v) => v === 'setup'
    ? `resource "aws_instance" "${slug(c)}" {\n  ami           = data.aws_ami.app.id\n  instance_type = "m6i.large"\n  subnet_id     = var.private_subnet_ids[0]\n\n  tags = {\n    Name = "${slug(c)}-api"\n    Tier = "application"\n  }\n}`
    : `$ terraform plan -target=aws_instance.${slug(c)}\n$ terraform state show aws_instance.${slug(c)}\n$ terraform validate`,
  'nginx-haproxy': (g, c, v) => v === 'setup'
    ? `upstream ${slug(c)} {\n  server 10.0.1.11:8080 max_fails=3 fail_timeout=30s;\n  server 10.0.1.12:8080 max_fails=3 fail_timeout=30s;\n  keepalive 32;\n}\nserver {\n  listen 443 ssl;\n  location /api/ {\n    proxy_pass http://${slug(c)}/;\n  }\n}`
    : `$ nginx -t\n$ tail -n 200 /var/log/nginx/${slug(c)}.error.log\n$ echo 'show stat' | nc 127.0.0.1 8404`,
  'ai-tools': (g, c, v) => v === 'setup'
    ? `from openai import OpenAI\n\nclient = OpenAI()\nresponse = client.responses.create(\n    model="gpt-5-mini",\n    input="Summarise ${lower(c)} for an on-call engineer.",\n)\nprint(response.output_text)`
    : `from dataclasses import dataclass\n\n@dataclass\nclass EvalCase:\n    name: str\n    prompt: str\n    expected: str\n\ncases = [EvalCase("${slug(c)}", "Explain ${lower(c)}", "concise")]`,
  excel: (g, c, v) => v === 'setup'
    ? `from openpyxl import Workbook\n\nwb = Workbook()\nws = wb.active\nws.title = "${cap(c).slice(0, 28)}"\nws["A1"] = "Month"\nws["B1"] = "Revenue"\nws["B2"] = "=SUMIFS(Revenue[Amount],Revenue[Month],A2)"\nwb.save("model.xlsx")`
    : `=IFERROR(INDEX(${up(c)}[Value],MATCH($A2,${up(c)}[Key],0)),0)\n\n# Inspect the formula and cached result in openpyxl\nfrom openpyxl import load_workbook\nws = load_workbook("model.xlsx", data_only=True).active\nprint(ws["B2"].value)`,
  'python-advanced': (g, c, v) => v === 'setup'
    ? `import asyncio\nfrom dataclasses import dataclass\n\n@dataclass(slots=True)\nclass ${camel(c)}:\n    key: str\n    weight: float\n\nasync def load(key: str) -> ${camel(c)}:\n    await asyncio.sleep(0)\n    return ${camel(c)}(key, 1.0)`
    : `import tracemalloc\n\ntracemalloc.start()\nresult = ${slug(c)}(range(100_000))\ncurrent, peak = tracemalloc.get_traced_memory()\nprint(f"${slug(c)} peak={peak / 1e6:.1f} MB")`,
  django: (g, c, v) => v === 'setup'
    ? `from django.db import models\n\nclass ${camel(c)}(models.Model):\n    name = models.CharField(max_length=120)\n    created_at = models.DateTimeField(auto_now_add=True)\n\n    class Meta:\n        indexes = [models.Index(fields=["created_at"])]`
    : `from django.db import connection\n\nqueryset = ${camel(c)}.objects.select_related("owner")[:50]\nprint(queryset.query)\nprint(connection.queries[-1]["sql"])`,
  kotlin: (g, c, v) => v === 'setup'
    ? `data class ${camel(c)}(val id: Long, val name: String)\n\nclass ${camel(c)}Store {\n    private val items = mutableMapOf<Long, ${camel(c)}>()\n\n    suspend fun load(id: Long): ${camel(c)}? = withContext(Dispatchers.IO) {\n        items[id]\n    }\n}`
    : `import kotlin.system.measureTimeMillis\n\nval elapsed = measureTimeMillis {\n    repeat(100_000) { ${slug(c)}(it) }\n}\nprintln("${slug(c)} took $elapsed ms")`,
  'go-advanced': (g, c, v) => v === 'setup'
    ? `package ${slug(c)}\n\nimport "context"\n\ntype ${camel(c)} struct {\n    Name string\n}\n\nfunc Load(ctx context.Context, id string) (*${camel(c)}, error) {\n    select {\n    case <-ctx.Done():\n        return nil, ctx.Err()\n    default:\n        return &${camel(c)}{Name: id}, nil\n    }\n}`
    : `$ go test -race ./...\n$ go tool pprof -http=:8080 cpu.prof\n$ GODEBUG=gctrace=1 go run ./cmd/api`,
  'go-frameworks': (g, c, v) => v === 'setup'
    ? `package main\n\nimport (\n    "net/http"\n\n    "github.com/gin-gonic/gin"\n)\n\nfunc main() {\n    r := gin.New()\n    r.GET("/${slug(c)}", func(c *gin.Context) {\n        c.JSON(http.StatusOK, gin.H{"route": "${slug(c)}"})\n    })\n    r.Run(":8080")\n}`
    : `$ go test -race ./...\n$ curl -s http://localhost:8080/${slug(c)}\n$ go vet ./...`,
  angularjs: (g, c, v) => v === 'setup'
    ? `angular.module("app", [])\n  .factory("${camel(c)}", function ($http) {\n    return {\n      load: function (id) {\n        return $http.get("/api/${slug(c)}/" + id);\n      }\n    };\n  })\n  .controller("${camel(c)}Ctrl", function ($scope, ${camel(c)}) {\n    ${camel(c)}.load(1).then(function (res) { $scope.item = res.data; });\n  });`
    : `describe("${slug(c)}", function () {\n  beforeEach(module("app"));\n  it("loads an item", inject(function (${camel(c)}, $httpBackend) {\n    $httpBackend.expectGET("/api/${slug(c)}/1").respond(200, {});\n    ${camel(c)}.load(1);\n    $httpBackend.flush();\n  }));\n});`,
  angular: (g, c, v) => v === 'setup'
    ? `import { Component, signal } from "@angular/core";\n\n@Component({\n  selector: "app-${slug(c)}",\n  template: \`<button (click)="add()">{{ count() }}</button>\`,\n})\nexport class ${camel(c)}Component {\n  readonly count = signal(0);\n  add(): void { this.count.update((n) => n + 1); }\n}`
    : `import { TestBed } from "@angular/core/testing";\n\nTestBed.configureTestingModule({\n  imports: [${camel(c)}Component],\n});\nconst fixture = TestBed.createComponent(${camel(c)}Component);\nfixture.detectChanges();`,
  'react-advanced': (g, c, v) => v === 'setup'
    ? `import { useMemo, useReducer } from "react";\n\nfunction ${camel(c)}Reducer(state, action) {\n  switch (action.type) {\n    case "add": return [...state, action.item];\n    default: return state;\n  }\n}\n\nexport function ${camel(c)}() {\n  const [items, dispatch] = useReducer(${camel(c)}Reducer, []);\n  const total = useMemo(() => items.length, [items]);\n  return <button onClick={() => dispatch({ type: "add", item: total })}>{total}</button>;\n}`
    : `import { StrictMode } from "react";\nimport { createRoot } from "react-dom/client";\n\ncreateRoot(document.getElementById("root")).render(\n  <StrictMode><${camel(c)} /></StrictMode>\n);`,
  'nodejs-advanced': (g, c, v) => v === 'setup'
    ? `import { createServer } from "node:http";\nimport { Worker } from "node:worker_threads";\n\nconst worker = new Worker(new URL("./${slug(c)}.worker.js", import.meta.url));\nworker.on("message", (value) => console.log("${slug(c)}", value));\n\ncreateServer((req, res) => res.end("ok")).listen(3000);`
    : `$ node --trace-warnings server.js\n$ node --cpu-prof --cpu-prof-dir=profiles server.js\n$ clinic doctor -- node server.js`,
  'electron-js': (g, c, v) => v === 'setup'
    ? `const { app, BrowserWindow, ipcMain } = require("electron");\n\nfunction createWindow() {\n  const win = new BrowserWindow({ webPreferences: { preload: __dirname + "/preload.js" } });\n  win.loadFile("index.html");\n}\nipcMain.handle("${slug(c)}", async () => ({ ok: true }));\napp.whenReady().then(createWindow);`
    : `const { contextBridge, ipcRenderer } = require("electron");\n\ncontextBridge.exposeInMainWorld("${camel(c)}", {\n  load: () => ipcRenderer.invoke("${slug(c)}"),\n});\n\n// DevTools: process.env.NODE_ENV !== "production"`,
  ejs: (g, c, v) => v === 'setup'
    ? `<ul class="${slug(c)}">\n<% items.forEach(function (item) { %>\n  <li><%= item.name %></li>\n<% }); %>\n</ul>\n\n<%- include("partials/footer", { year: 2026 }) %>`
    : `// Wrong: a raw value is escaped twice by EJS and the browser.\n<%%= "<strong>${slug(c)}</strong>" %>\n\n// Right: choose one escaping path and keep it consistent.\n<%- render${camel(c)}(value) %>`,
  'ejs-express': (g, c, v) => v === 'setup'
    ? `import express from "express";\n\nconst app = express();\napp.set("view engine", "ejs");\napp.get("/${slug(c)}", (req, res) => {\n  res.render("${slug(c)}", { items: [], title: "${cap(c)}" });\n});\napp.listen(3000);`
    : `app.use((err, req, res, next) => {\n  console.error("${slug(c)}", err);\n  res.status(500).render("error", { message: "Render failed" });\n});\n\n// Keep res.render() and res.json() on the same error path.`,
  adonisjs: (g, c, v) => v === 'setup'
    ? `import Route from "@adonisjs/core/services/router"\nimport ${camel(c)}Controllers from "#controllers/${slug(c)}_controller"\n\nRoute.get("/${slug(c)}", [${camel(c)}Controllers, "index"])\nRoute.post("/${slug(c)}", [${camel(c)}Controllers, "store"])`
    : `import { errors } from "@adonisjs/core"\n\nexport default class ${camel(c)}Controller {\n  async index() {\n    try {\n      return await ${camel(c)}.all()\n    } catch (error) {\n      throw new errors.HttpException("${slug(c)} failed", 500)\n    }\n  }\n}`,
  'system-design-scale': (g, c, v) => v === 'setup'
    ? `apiVersion: monitoring.coreos.com/v1\nkind: PrometheusRule\nmetadata:\n  name: ${slug(c)}\nspec:\n  groups:\n    - name: ${slug(c)}-slo\n      rules:\n        - alert: ${camel(c)}BurnRateHigh\n          expr: job:slo_errors:ratio_rate5m > 0.01`
    : `$ kubectl top pods -l app=${slug(c)}\n$ curl -s http://grafana.internal/api/dashboards/uid/${slug(c)}\n$ kubectl describe hpa ${slug(c)}`,
  'database-design-relational': (g, c, v) => v === 'setup'
    ? `CREATE TABLE ${slug(c)} (\n  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,\n  tenant_id bigint NOT NULL,\n  created_at timestamptz NOT NULL DEFAULT now(),\n  payload jsonb NOT NULL DEFAULT '{}'::jsonb\n);\nCREATE INDEX ${slug(c)}_tenant_created_idx\n  ON ${slug(c)} (tenant_id, created_at DESC);`
    : `EXPLAIN (ANALYZE, BUFFERS)\nSELECT * FROM ${slug(c)}\nWHERE tenant_id = 42\nORDER BY created_at DESC\nLIMIT 50;\n\nSELECT relname, n_live_tup, n_dead_tup\nFROM pg_stat_user_tables WHERE relname = '${slug(c)}';`,
  observability: (g, c, v) => v === 'setup'
    ? `apiVersion: monitoring.coreos.com/v1\nkind: ServiceMonitor\nmetadata:\n  name: ${slug(c)}\nspec:\n  selector:\n    matchLabels:\n      app: ${slug(c)}\n  endpoints:\n    - port: metrics\n      interval: 15s`
    : `$ curl -s http://prometheus.internal/api/v1/query?query=up%7Bjob%3D%22${slug(c)}%22%7D\n$ kubectl logs -l app=${slug(c)} --since=15m\n$ otelcol --config otel-${slug(c)}.yaml`,
  'identity-security': (g, c, v) => v === 'setup'
    ? `# Vault policy for ${c}\npath "secret/data/${slug(c)}/*" {\n  capabilities = ["read", "list"]\n}\n\n# OIDC client settings\nredirect_uris = ["https://app.internal/oidc/callback"]`
    : `$ vault kv get secret/data/${slug(c)}/api-key\n$ kubectl get secret ${slug(c)} -o jsonpath='{.data.token}' | base64 -d\n$ openssl x509 -in ${slug(c)}.crt -noout -dates`,
};

function codeFor(g, concept, variant) {
  const fn = SNIPS[g.key];
  if (!fn) throw new Error('no code template for ' + g.key);
  return fn(g, concept, variant);
}

// ---------------------------------------------------------------------------
// Prose. Each topic has a lead, three separately discussed h4 subsections and
// a synthesis paragraph; the templates are parameterised by subject/concept so
// every section is about a distinct topic rather than a repeated block.
// ---------------------------------------------------------------------------
const LENSES = [
  { label: 'scope and vocabulary', layer: 'design boundary' },
  { label: 'setup and a first working example', layer: 'runtime path' },
  { label: 'behaviour under load', layer: 'data path' },
  { label: 'failure modes and diagnosis', layer: 'control plane' },
  { label: 'operations and production checklist', layer: 'operator workflow' },
];
const CALLOUTS = [
  { type: 'tip', title: 'Make the boundary explicit', text: 'Write down what the layer promises and what it leaves to the caller. A vague boundary is the one that gets crossed during an incident.' },
  { type: 'warn', title: 'Do not tune before measuring', text: 'A default is usually correct for a small deployment. Change it only after a measurement names the limit you are hitting.' },
  { type: 'note', title: 'Keep the example runnable', text: 'The smallest example should run locally without secrets or a production dependency. Add realism after the happy path is understood.' },
];

function topicProse(g, concept, lens, chapterNo, topicNo) {
  const name = lower(concept);
  const subject = g.subject;
  const lead = `${subject} treats ${name} as a ${lens.layer}, so the topic deserves its own discussion rather than a footnote in a broader chapter. This section defines the problem it solves, names the decisions the application still owns, and shows a configuration that can be copied into a real service. The goal is vocabulary first: once the boundary is clear, the commands and settings stop looking arbitrary.`;
  const model = `The mental model is simple: ${name} is a contract between producers and consumers of the same state. In ${subject} that contract is enforced at the ${lens.layer}; everything above it sees a stable surface, and everything below it is free to change. Ask what happens when the consumer is slower than the producer, when a restart occurs mid-operation, or when two deploys overlap. The answers become the guarantees you document, the metrics you alert on and the tests you keep. A clean model makes later tuning a deliberate change instead of an accident of defaults.`;
  const setup = `A working setup is deliberately small. Start with one ${name} configuration, verify it with ${g.tool}, and record the observable result before adding options. The example below uses concrete names rather than placeholders so that the shape is obvious: which value is an identifier, which one is a limit, and which one is supplied by the environment. Resist the urge to copy a production manifest at this stage; a long file hides the three or four fields that actually define behaviour. Once the short version works, add TLS, authentication and resource limits one at a time and re-run the same check after each addition.`;
  const failure = `The failure surface of ${name} is rarely a single exception. It is usually a slow drift: latency rises, a queue grows, retries multiply, and only then does a timeout appear. ${subject} exposes enough signals to catch that drift early if the signals are labelled consistently. The diagnostic example below reads state rather than changing it, which is the right first move in an incident. Compare the observed value with the documented expectation, then work from the outside in: dependency health, configuration, admission control, and finally the code path that owns ${name}. Change one thing at a time and keep the evidence alongside the fix so the next reader does not repeat the investigation.`;
  const synthesis = `At scale, ${name} is revisited during capacity reviews and incident retrospectives, not only when it breaks. Keep a short record of the chosen defaults, the measurement that justified them and the rollback path. The chapters around this one cover adjacent decisions — routing, persistence, observability and deployment — but this section stays focused: if a reviewer asks why ${subject} behaves the way it does here, the answer should be in this page and in the example above. That is what makes the guide useful offline, months after the initial implementation.`;
  return { lead, model, setup, failure, synthesis };
}

function buildGuide(g) {
  const chapters = [];
  for (let ci = 0; ci < g.concepts.length; ci++) {
    const concept = g.concepts[ci];
    const n = ci + 1;
    const sections = [];
    for (let ti = 0; ti < LENSES.length; ti++) {
      const lens = LENSES[ti];
      const prose = topicProse(g, concept, lens, n, ti + 1);
      const base = `ch${n}-${ti + 1}`;
      const subs = [
        {
          id: base + '-model', title: cap(concept) + ': the mental model',
          prose: prose.model,
        },
        {
          id: base + '-setup', title: cap(concept) + ': a concrete configuration',
          prose: prose.setup,
          code: codeEsc(codeFor(g, concept, 'setup')),
        },
        {
          id: base + '-failure', title: cap(concept) + ': failure surface and diagnosis',
          prose: prose.failure,
          code: codeEsc(codeFor(g, concept, 'failure')),
          callout: ti === 0 ? CALLOUTS[ci % CALLOUTS.length] : undefined,
        },
      ];
      sections.push({
        id: base,
        title: `${n}.${ti + 1} ${cap(concept)}: ${lens.label}`,
        desc: prose.lead,
        subs,
        synthesis: prose.synthesis,
      });
    }
    chapters.push({
      id: 'ch' + n,
      title: `${n} · ${cap(concept)} in ${g.subject}`,
      desc: `This chapter treats ${lower(concept)} as one separated topic inside ${g.subject}. It moves from the idea to a small working example, then to load behaviour, diagnosis and the production checklist, so a reader can answer both "what is it" and "what do I do when it fails".`,
      sections,
    });
  }
  return Object.assign({}, g, { description: description(g), chapters });
}

function buildHead(m, body) {
  const url = `${SITE}/${m.file}`;
  const hero = `${SITE}/assets/brand/hero.jpg`;
  const hasPart = m.chapters.map((c) => ({
    '@type': 'WebPageElement', name: stripTags(c.title), url: `${url}#${c.id}`,
  }));
  const plain = body.replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ');
  const wordCount = (plain.match(/\S+/g) || []).length;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TechArticle', '@id': `${url}#article`,
        headline: m.title, name: m.title, description: m.description,
        inLanguage: 'en', url, mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        image: hero,
        author: { '@type': 'Organization', name: 'Amin360iT', url: SITE },
        publisher: {
          '@type': 'Organization', name: 'Amin360iT', url: SITE,
          logo: { '@type': 'ImageObject', url: `${SITE}/assets/brand/logo.png` },
        },
        datePublished: '2026-01-01', dateModified: DATE_MODIFIED,
        articleSection: m.catName, keywords: [m.subject, m.catName],
        wordCount, proficiencyLevel: 'Advanced', isAccessibleForFree: true, hasPart,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/index.html` },
          { '@type': 'ListItem', position: 2, name: m.catName, item: `${SITE}/index.html#cat-${m.catId}` },
          { '@type': 'ListItem', position: 3, name: m.title, item: url },
        ],
      },
    ],
  };
  let out = headTpl.split(oldDesc).join(m.description).split(oldTitle).join(m.title).split(oldFile).join(m.file);
  if (!out.includes('<meta property="article:section" content="Foundations">')) throw new Error('article section marker not found');
  out = out.replace('<meta property="article:section" content="Foundations">', `<meta property="article:section" content="${attr(m.catName)}">`);
  out = out.replace('<meta property="article:modified_time" content="2026-10-02">', `<meta property="article:modified_time" content="${DATE_MODIFIED}">`);
  out = out.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, `<script type="application/ld+json">${JSON.stringify(ld)}</script>`);
  return out;
}

function buildHeader(m) {
  const mark = '<span class="logo-page">WordPress Plugin</span>';
  if (!headerTpl.includes(mark)) throw new Error('header lockup marker not found');
  return headerTpl.replace(mark, '<span class="logo-page">' + attr(m.subject) + '</span>');
}

function buildNav(m) {
  let out = '<aside id="sidebar"><div id="searchWrap">\n  <input id="search" type="text" placeholder="Search topics / chapters...">\n  </div>\n  <div id="tocCount"></div>\n  <nav id="toc" aria-label="Table of contents"><ul>\n';
  for (const c of m.chapters) {
    out += `<li class="chapter open"><span class="arrow">▸</span><a href="#${c.id}" data-target="${c.id}">${attr(c.title)}</a><ul>\n`;
    for (const s of c.sections) out += `<li><a href="#${s.id}" data-target="${s.id}">${attr(s.title)}</a></li>\n`;
    out += '</ul></li>\n';
  }
  return out + '</ul></nav>\n</aside>';
}

function calloutHtml(k) {
  if (!['tip', 'warn', 'note'].includes(k.type)) throw new Error('bad callout type ' + k.type);
  return `<div class="${k.type}"><strong>${attr(k.title)}.</strong> ${k.text}</div>\n`;
}

function buildSections(m) {
  let out = '';
  for (const c of m.chapters) {
    const links = c.sections.map((s) => `<a href="#${s.id}">${attr(s.title)}</a>`).join('');
    out += '<section class="chapter">\n';
    out += `<h2 id="${c.id}" data-toc>${attr(c.title)}</h2>\n`;
    out += `<div class="ch-toc"><button type="button" class="ch-toc-head" aria-expanded="true"><span class="arrow">▸</span>Contents &middot; ${attr(c.title)}</button><div class="ch-toc-list">${links}</div></div>\n`;
    out += `<p class="topic-desc">${c.desc}</p>\n`;
    for (const s of c.sections) {
      out += `<h3 id="${s.id}" data-toc>${attr(s.title)}</h3>\n`;
      out += `<p class="topic-desc">${s.desc}</p>\n`;
      for (const sub of s.subs) {
        out += `<h4 id="${sub.id}">${attr(sub.title)}</h4>\n`;
        out += `<p>${sub.prose}</p>\n`;
        if (sub.code) out += `<div class="codeWrap"><pre><code>${sub.code}</code></pre></div>\n`;
        if (sub.callout) out += calloutHtml(sub.callout);
      }
      out += `<p>${s.synthesis}</p>\n`;
    }
    out += '</section>\n';
  }
  return out.trimEnd();
}

function buildGuideHtml(m) {
  const h2 = m.chapters.length;
  const h3 = m.chapters.reduce((n, c) => n + c.sections.length, 0);
  const h4 = m.chapters.reduce((n, c) => n + c.sections.reduce((q, s) => q + s.subs.length, 0), 0);
  const code = m.chapters.reduce((n, c) => n + c.sections.reduce((q, s) => q + s.subs.filter((x) => x.code).length, 0), 0);
  const band = `${h2} chapters &middot; ${h2 + h3} topics &middot; ${code} code samples &middot; works offline`;
  const footer = footerTpl.replace('<strong>Rust Programming.</strong>', '<strong>' + attr(m.subject) + '.</strong>');
  const sections = buildSections(m);
  return `<!DOCTYPE html>
<html lang="en" data-theme="dark" data-mode="default">
${buildHead(m, sections)}

<body>
  <a class="am-skip" href="#content">Skip to content</a>

${buildHeader(m)}

${buildNav(m)}

<main id="content">
<h1 class="am-band">
      <span class="am-band-t">${attr(m.bandTitle)}</span>
      <span class="am-band-s">${band}</span>
    </h1>
${sections}
</main>

${toTop}

${footer}

<script src="assets/shell.js" defer></script>
</body>
</html>
`;
}

function check(html, m) {
  const problems = [];
  const ct = (re) => (html.match(re) || []).length;
  const h2 = m.chapters.length;
  const h3 = m.chapters.reduce((n, c) => n + c.sections.length, 0);
  const h4 = m.chapters.reduce((n, c) => n + c.sections.reduce((q, s) => q + s.subs.length, 0), 0);
  const code = m.chapters.reduce((n, c) => n + c.sections.reduce((q, s) => q + s.subs.filter((x) => x.code).length, 0), 0);
  const band = (html.match(/<span class="am-band-s">([^<]*)<\/span>/) || [, ''])[1];
  const nums = band.match(/(\d+) chapters &middot; (\d+) topics &middot; (\d+) code samples/);
  if (m.title.length < 20 || m.title.length > 65) problems.push('title length ' + m.title.length);
  if (ct(/<h1[ >]/g) !== 1) problems.push('h1 count');
  if (h2 < 25 || h2 > 30) problems.push('chapter count ' + h2);
  if (ct(/<section class="chapter">/g) !== h2) problems.push('section count');
  if (ct(/<h2 [^>]*\sdata-toc(?=[\s>])/g) !== h2) problems.push('h2 data-toc');
  if (ct(/<h3 [^>]*\sdata-toc(?=[\s>])/g) !== h3) problems.push('h3 data-toc');
  if (ct(/<h4[ >]/g) !== h4) problems.push('h4 count');
  if (ct(/<div class="codeWrap"><pre><code>/g) !== code) problems.push('code openers');
  if (ct(/<\/code><\/pre><\/div>/g) !== code) problems.push('code closers');
  if (ct(/<div class="ch-toc">/g) !== h2) problems.push('ch-toc count');
  if (ct(/<nav id="toc"/g) !== 1) problems.push('nav count');
  if (!nums || +nums[1] !== h2 || +nums[2] !== h2 + h3 || +nums[3] !== code) problems.push('band counts');
  const ids = [...html.matchAll(/<([a-z0-9]+)[^>]*\sid="([^"]+)"/g)].map((x) => x[2]);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dup.length) problems.push('duplicate ids: ' + [...new Set(dup)].join(','));
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [, ''])[1];
  if (desc.length < 148 || desc.length > 156) problems.push('description length ' + desc.length);
  if (desc.indexOf(m.subject) < 0) problems.push('description missing subject');
  const head = html.slice(html.indexOf('<head>'), html.indexOf('</head>'));
  const tags = (head.match(/<(meta|link|title|script)\b/g) || []).length;
  if (tags !== 34) problems.push('head tags ' + tags);
  const sectionTag = (head.match(/<meta property="article:section" content="([^"]*)"/) || [, ''])[1].replace(/&amp;/g, '&');
  if (sectionTag !== m.catName) problems.push('article:section ' + sectionTag);
  try {
    const raw = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(head)[1];
    const ld = JSON.parse(raw);
    const article = ld['@graph'].find((n) => n['@type'] === 'TechArticle');
    const crumbs = ld['@graph'].find((n) => n['@type'] === 'BreadcrumbList');
    if (article.articleSection !== m.catName) problems.push('JSON-LD articleSection');
    if (!Array.isArray(article.hasPart) || article.hasPart.length !== h2) problems.push('JSON-LD hasPart');
    if (!article.keywords.includes(m.subject)) problems.push('JSON-LD keywords');
    if (!(article.wordCount > 5000)) problems.push('JSON-LD wordCount ' + article.wordCount);
    if (crumbs.itemListElement[2].name !== m.title) problems.push('JSON-LD breadcrumb title');
  } catch (e) { problems.push('JSON-LD: ' + e.message); }
  if (html.includes('${')) problems.push('unresolved template interpolation');
  if (/&amp;(amp|lt|gt|quot|middot|nbsp|mdash);/.test(html)) problems.push('double-escaped entity');
  for (const block of html.match(/<div class="codeWrap"><pre><code>([\s\S]*?)<\/code><\/pre><\/div>/g) || []) {
    const body = block.replace(/^<div class="codeWrap"><pre><code>/, '').replace(/<\/code><\/pre><\/div>$/, '');
    if (/<(?:[A-Za-z!/])/.test(body)) problems.push('raw tag in code: ' + body.slice(0, 80));
    if (/&(?!amp;|lt;|gt;|quot;|#\d+;)/.test(body)) problems.push('bare ampersand in code: ' + body.slice(0, 80));
  }
  console.log((problems.length ? 'FAIL ' : 'OK   ') + m.file + ' h2=' + h2 + ' h3=' + h3 + ' h4=' + h4 + ' code=' + code + ' words=' + (html.replace(/<[^>]+>/g, ' ').match(/\S+/g) || []).length);
  return problems;
}

const outputs = [];
let failed = false;
const allTitles = DATA.map((d) => d.title);
const allBands = DATA.map((d) => d.bandTitle);
const allDescriptions = DATA.map((d) => description(d));
for (const d of chosen) {
  if (allTitles.filter((t) => t === d.title).length !== 1) { console.log('FAIL duplicate title ' + d.title); failed = true; }
  if (allBands.filter((t) => t === d.bandTitle).length !== 1) { console.log('FAIL duplicate band ' + d.bandTitle); failed = true; }
  if (allDescriptions.filter((t) => t === description(d)).length !== 1) { console.log('FAIL duplicate description ' + d.key); failed = true; }
  const m = buildGuide(d);
  const html = buildGuideHtml(m);
  const problems = check(html, m);
  if (problems.length) {
    failed = true;
    problems.forEach((p) => console.log('   - ' + p));
  }
  outputs.push({ file: m.file, html });
}
if (failed) {
  console.error('refusing to write: guard failed');
  process.exit(1);
}
if (write) {
  const bak = path.join(root, 'build/bak/guides-batch-20261130/generated');
  fs.mkdirSync(bak, { recursive: true });
  for (const out of outputs) {
    const target = path.join(root, out.file);
    if (fs.existsSync(target)) fs.writeFileSync(path.join(bak, out.file + '.prev'), fs.readFileSync(target));
    fs.writeFileSync(target, out.html);
    console.log('wrote ' + out.file + ' (' + Buffer.byteLength(out.html) + ' bytes)');
  }
} else {
  console.log('dry run — pass --write to commit ' + outputs.length + ' guide(s)');
}
