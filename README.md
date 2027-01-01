# HarBeacon

**Find the slow requests in a HAR file and share the timings without sharing the trace.**

[Explore a sample waterfall](https://jedi-ming.github.io/harbeacon/) · [中文说明](#中文说明) · [MIT](LICENSE)

![Local waterfall for a sample storefront. Eleven requests with five in flight at peak.](preview.png)

## Try it

1. Open the sample. Sort by **Longest first**. The 910 ms search request spends 766 ms waiting. Select its row for details.
2. Switch to **Errors / unknown**. The 503 is much shorter than the slowest request. The two filters answer different questions.
3. In your browser's Network panel, capture a page load and export a HAR. Open or drop the file into HarBeacon. Hosts and paths start hidden on import.
4. **Export timing report** downloads a plain-text summary for the whole trace, including the ten longest requests. Each ID corresponds to a row in start order.

## What the numbers mean

- Elapsed time runs from the earliest request start through the latest end. Concurrent requests share wall time. A request that ends just as the next starts does not count toward overlap.
- Waiting and receiving use the HAR `wait` and `receive` fields, bounded by request duration. Missing or negative phases contribute zero. Other covers the remainder. Waiting can include network latency.
- Only timed HTTP(S) requests are included. Invalid entries are counted as skipped. Unknown status and 4xx/5xx are grouped together. The waterfall shows 50 requests per page.

## Privacy and limits

The browser parses the file locally. The app does not upload the HAR or persist it to local storage. Only reveal paths on a private screen. The export includes method, status, relative times and aggregate metrics. It omits hosts, paths, headers, cookies, query strings, response bodies and the filename. Review the summary before sharing. The original file may contain credentials.

The import limit is 20 MiB and 25,000 entries. For offline use, download this repository and open `index.html` in a modern browser. No package install or server is needed. Run `node --test` with Node.js 24 to check the analysis and export.

## 中文说明

[打开示例](https://jedi-ming.github.io/harbeacon/)，直接拖入浏览器导出的 HAR 文件，按总耗时、等待时间或错误状态筛选请求。点击每一行查看详情。并发请求按实际重叠时间计算。

导入数据留在当前页面，默认隐藏域名和路径。可下载一份仅包含编号、请求方法、状态码和耗时等信息的文本摘要。原始 HAR 可能包含登录凭据，分享前请先核对文件。
