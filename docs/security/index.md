---
title: 安全
---

# {{ $frontmatter.title }}

[[toc]]

Rollup 打包的是你选择构建的代码。本页说明了其中哪些部分会被我们视为安全边界，以及当 Rollup 处理他人的代码时（例如来自 fork 的 pull request、上传的包、扫描器的输入或提交给打包服务的代码），你需要自行注意哪些事项。如需报告漏洞，请遵循 [SECURITY.md](https://github.com/rollup/rollup/blob/master/SECURITY.md)。

## 生成的代码是安全边界 {#generated-code-is-the-security-boundary}

如果 Rollup 自身的转换在生成的代码中引入了源码中原本不存在的安全问题，我们会将其视为安全问题。这正是我们希望收到报告的一类问题，也是打包工具应当负责的范围。

以下各节讨论的是运行 Rollup 的进程。对此我们会尽力而为，但无法提供同样的保证。

## 在输出目录之外写入 {#writing-outside-the-output-directory}

Rollup 会将生成的文件写入 [`output.file`](../configuration-options/index.md#output-file) 或 [`output.dir`](../configuration-options/index.md#output-dir)，并检查生成的文件名是否位于该目录内，但这项检查只是一道安全网，而不是沙箱：

- 写入时会跟随符号链接。如果输出目录、它的某个父目录，或者其中已有的某个文件或子目录是符号链接，文件就会被写入该符号链接的目标位置。这样的符号链接可能来自源码树，例如某个 pull request 将 `dist/assets` 作为符号链接提交。
- 配置文件和插件会以 Rollup 进程的权限运行任意 Node.js 代码，并且可以写入任何位置。

使用 `output.file` 时，产出的静态资源会相对于该文件所在的目录写入。当输入不受信任时，不要将输出目录视为边界。

## 崩溃与资源耗尽 {#crashes-and-resource-exhaustion}

解析在原生代码中运行，对于 `@rollup/wasm-node` 和 `@rollup/browser` 则在 WebAssembly 中运行。某些输入——例如深度嵌套的数组、对象、括号或运算符链——可能会耗尽栈空间。使用原生构建时，操作系统随后会直接终止该进程：没有可以捕获的异常，不会运行任何 `uncaughtException` 处理函数，也不会调用 [`buildEnd`](../plugin-development/index.md#buildend) 或 [`renderError`](../plugin-development/index.md#rendererror) 等插件钩子。使用 WebAssembly 构建时，这种失败会以错误的形式出现，但共享的解析器可能会一直处于不可用状态，见下文。

不那么极端的嵌套则会表现为普通的 `RangeError`；大型输入可能会耗尽内存，而某些输入或插件可能会让构建运行任意长的时间。直接通过 [`parseAst`、`parseAstAsync`](../javascript-api/index.md#accessing-the-parser) 或 [`this.parse`](../plugin-development/index.md#this-parse) 使用解析器时同样如此，[`rollup.watch`](../javascript-api/index.md#rollup-watch) 或嵌入了 Rollup 的长期运行的服务器也是如此。

我们无法保证 Rollup 在面对任意输入时永远不会崩溃或耗尽内存。我们接受有关这些失败的报告，并会逐个评估；根据影响和范围，我们通常不会将它们视为安全漏洞。相关政策请参阅 [SECURITY.md](https://github.com/rollup/rollup/blob/master/SECURITY.md)。

## 在不受信任的代码上运行 Rollup {#running-rollup-on-untrusted-code}

Rollup 是一个本地构建工具。虽然支持在服务器中运行它，但服务器必须假定 Rollup 可能会以服务器无法观察或捕获的方式失败。如果代码不受信任，请假定有人可以让 Rollup 崩溃、耗尽内存或 CPU、读取它不应看到的文件，或者在预期目录之外写入。防护措施必须由外围系统提供：

- 在一次性的进程、容器或虚拟机中运行此类构建，切勿在为用户提供服务的长期运行进程中运行。仅使用 worker 线程是不够的：原生崩溃会导致整个进程退出。
- 从外部监控构建。在异常退出时重启，并将消失的构建进程视为构建失败；进程内的错误处理无法察觉上述失败。
- 限制内存、CPU 时间和实际运行时间，并在超出限制时终止构建。
- 只暴露构建所需的文件，除构建必须写入的位置外一律设为只读，并禁止网络访问。
- 写入由构建任务创建的空目录，然后在不跟随符号链接的情况下将结果复制出来。
- 除非你可以接受，否则不要将原始错误信息、代码片段或 sourcemap 返回给提交代码的人；它们可能包含文件内容。
- 对于 `@rollup/wasm-node` 和 `@rollup/browser`，同一进程、页面或 worker 中的所有代码共享同一个解析器。发生失败后，请丢弃该进程、页面或 worker，因为解析器可能会在有效输入上持续抛出错误。
- 如果配置文件或插件来自不受信任的来源（例如来自 fork 的 pull request），构建就会运行任意代码，因为 Rollup 会按原样执行配置文件和插件；此时只有这里描述的隔离措施才能保护你。
- 让 Rollup 及其插件保持最新版本。

## 相关说明 {#related-notes}

- [`eval` 与共享作用域](../troubleshooting/index.md#avoiding-eval)
- [文件 URLs 与 `<base>` 元素](../plugin-development/index.md#file-urls)
- [Error: JavaScript heap out of memory](../troubleshooting/index.md#error-javascript-heap-out-of-memory)
