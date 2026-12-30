# Platform

Everything that runs the shop as a whole.

| File | What it does |
|---|---|
| `start.ps1`, `start.sh` | Start everything with one command and add the demo data |
| `docker-compose.yml` | The 6 programs and 5 data tools. Only the website and the gateway are reachable |
| `docker-compose.dev.yml` | Opens all services and databases on this computer, for development |
| `smoke-test.mjs` | Walks through the running shop and checks 21 things |

```powershell
.\platform\start.ps1        # normal
.\platform\start.ps1 -Dev   # with every port open
node platform/smoke-test.mjs
docker compose -f platform/docker-compose.yml stop
```

The website is on http://localhost:8000. Remove everything, including the data, with
`docker compose -f platform/docker-compose.yml down -v`.
