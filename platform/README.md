# Platform

Everything that runs the shop as a whole.

| File | What it does |
|---|---|
| `start.ps1`, `start.sh` | Start everything with one command and add the demo data |
| `docker-compose.yml` | The 6 programs and 5 data tools. Only the website and the gateway are reachable |
| `docker-compose.dev.yml` | Opens all services and databases on this computer, for development |
| `smoke-test.mjs` | Walks through the running shop and checks 21 things |

How to use them: [HOW-TO-RUN.txt](../HOW-TO-RUN.txt).
