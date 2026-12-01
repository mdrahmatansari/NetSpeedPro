# NETSPEEDPRO

Browser-based internet speed test and network diagnostic utility built with HTML5, CSS3, JavaScript, Bootstrap 5, and Node.js/Express.

## Features
- **Speed Test**: Measures ping latency, jitter, download throughput, upload throughput, and connection stability directly in the browser.
- **Live Visualizations**: HTML5 Canvas speedometer gauge and real-time throughput chart on a clean white interface.
- **Connection & Server Tools**: Displays IP address, ISP, ASN, location, browser/OS details, and allows selecting from regional/global servers.
- **Network Diagnostics**: Checks connectivity, HTTP round-trip response time, jitter, HTTPS context, and bufferbloat estimate.
- **Test History & Export**: Saves test history in browser `localStorage` with search and CSV, JSON, and PDF export.
- **Multi-Language Support**: Includes 44 languages with search and RTL layout support.
- **Learning & Reference**: Includes Key Terms glossary, step-by-step Guides, ISP Performance Directory, Global Speed Index, Awards, and FAQ.

## Project Structure

```text
NETSPEEDPRO/
├── public/
│   ├── index.html          # Main Bootstrap 5 HTML layout
│   ├── css/style.css       # White-background custom CSS
│   ├── js/
│   │   ├── app.js          # Application controller & routing
│   │   ├── services/       # Speed test engine, geo, server, storage, export
│   │   ├── ui/             # Canvas gauge/chart and page renderers
│   │   ├── data/           # FAQ, glossary, guides, ISP & global index data
│   │   └── translations/   # 44-language i18n dictionaries
│   └── vendor/             # Local Bootstrap 5, Bootstrap Icons, and jsPDF
├── server/
│   ├── server.js           # Express server serving /public and /api
│   └── routes/speedtest.js # Ping, download, upload, ip-info, servers, diagnostics
└── functions/
    └── api/speedtest/      # Cloudflare Pages Functions endpoints
```

## Running Locally

```bash
npm install
npm start
```

Open `http://localhost:3001` in your browser.
