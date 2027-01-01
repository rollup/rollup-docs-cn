---
title: 插件开发
---

# {{ $frontmatter.title }}

[[toc]]

## 插件概述 {#plugins-overview}

<<<<<<< HEAD
Rollup 插件是一个对象，具有 [属性](#properties)、[构建钩子](#build-hooks) 和 [输出生成钩子](#output-generation-hooks) 中的一个或多个，并遵循我们的 [约定](#conventions)。插件应作为一个导出一个函数的包进行发布，该函数可以使用插件特定的选项进行调用并返回此类对象。
=======
A Rollup plugin is an object with one or more of the [properties](#properties), [build hooks](#build-hooks), and [output generation hooks](#output-generation-hooks) described below, and which follows our [conventions and best practices](#conventions-and-best-practices). A plugin should be distributed as a package which exports a function that can be called with plugin specific options and returns such an object.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

插件允许你通过例如在打包之前进行转译代码或在`node_modules`文件夹中查找第三方模块来自定义 Rollup 的行为。有关如何使用它们的示例，请参见 [使用插件](../tutorial/index.md#using-plugins)。

插件列表可以在 [github.com/rollup/awesome](https://github.com/rollup/awesome) 上找到。如果你想给某个插件提交建议，请提交一个 Pull Request。

## 一个简单的示例 {#a-simple-example}

<<<<<<< HEAD
以下插件将拦截任何不通过访问文件系统的 `virtual-module` 导入。例如，如果你想在浏览器中使用 Rollup，则需要这样做。它甚至可以用来替换入口点，如示例所示。
=======
A virtual module is a module whose source comes from a plugin instead of a file on disk. For example, a plugin can generate build metadata or start a browser-based build without reading an entry file.

In this example, the config asks Rollup to use `virtual-module` as its entry point. Rollup passes that name to `resolveId`, which returns a module ID for it. Rollup then passes the resolved ID to `load`, which returns the JavaScript source to bundle. Both hooks return `null` for other IDs so that Rollup can continue with its usual lookup.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

```js twoslash
// @filename: rollup-plugin-my-example.js
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
export default function myExample () {
  return {
    name: 'my-example', // 此名称将出现在警告和错误中
    resolveId ( source ) {
      if (source === 'virtual-module') {
        // 这表示 rollup 不应询问其他插件或
        // 从文件系统检查以找到此 ID
        return source;
      }
      return null; // 其他ID应按通常方式处理
    },
    load ( id ) {
      if (id === 'virtual-module') {
        // "virtual-module"的源代码
        return 'export default "This is virtual!"';
      }
      return null; // 其他ID应按通常方式处理
    }
  };
}

// @filename: rollup.config.js
import myExample from './rollup-plugin-my-example.js';
export default ({
  input: 'virtual-module', // 由我们的插件解析
  plugins: [myExample()],
  output: [{
    file: 'bundle.js',
    format: 'es'
  }]
});
```

<<<<<<< HEAD
### 约定 {#conventions}

- 插件应该有一个明确的名称，并以`rollup-plugin-`作为前缀。
- 在`package.json`中包含`rollup-plugin`关键字。
- 插件应该被测试，我们推荐 [mocha](https://github.com/mochajs/mocha) 或 [ava](https://github.com/avajs/ava)，它们支持 Promise。
- 可能的话，使用异步方法，例如 `fs.readFile` 而不是 `fs.readFileSync`
- 用英文文档描述你的插件。
- 确保如果适当，你的插件输出正确的源映射。
- 如果插件使用“虚拟模块”（例如用于辅助函数），请使用`\0`前缀模块 ID。这可以防止其他插件尝试处理它。
=======
## Conventions and Best Practices

### Hook filters

Use the object hook form with `filter` rather than filtering inside the hook handler, so Rollup skips invoking the hook for unmatched modules. When your plugin exposes `options.include` and `options.exclude`, pass them through the hook `filter`; see [Build Hooks](#build-hooks) for per-hook filter semantics and [Transformers](#transformers) for an example.

### Module identity and virtual modules

Prefix virtual module ids with `\0` so other plugins and hook `id` filters leave them untouched. When matching paths or file extensions in hooks, inspect `rawId` (and its counterparts such as `importerRawId`, `moduleRawId`, or `RenderedModule.rawId`) together with the corresponding `attributes` object rather than the composite `id`, and never construct or parse the `?attributes=` suffix by hand; see [Module identity](#module-identity).

Delegate module resolution through [`this.resolve`](#this-resolve) (passing through the hook options) and feed the resulting resolution directly into [`this.load`](#this-load) instead of reimplementing resolution.

### File system, watch mode, and output

Perform all file operations through [`this.fs`](#this-fs) instead of importing `node:fs`. This keeps plugins compatible with custom, in-memory, and browser file systems and lets Rollup throttle parallel operations via [`maxParallelFileOps`](../configuration-options/index.md#maxparallelfileops).

Call [`this.addWatchFile`](#this-addwatchfile) for every file your [`load`](#load) hook reads from disk, as Rollup does not automatically watch plugin-loaded ids. When emitting an asset that exists on disk via [`this.emitFile`](#this-emitfile), set `originalFileName` instead—that watches the file and exposes its path to other plugins. Prefer [`generateBundle`](#generatebundle) over [`writeBundle`](#writebundle) for adding or removing output files so in-memory builds work and other plugins can see the changes.

### Parsing, ASTs, and code editing

Return code rather than an AST from [`load`](#load) and [`transform`](#transform); returning an AST forces Rollup to serialize it into its internal binary format with significant overhead (see [Returning ASTs from Hooks](#returning-asts-from-hooks)). When you only need selected node types, prefer [`this.parseAndWalk`](#this-parseandwalk) (with `collectScopes: true` if you need scope information) so only visited nodes are materialized. When you need most or all of the AST, use [`this.parse`](#this-parse) with `{ async: true }` in async hooks and avoid synchronous parsing there. Treat `moduleInfo.ast` as lazy, read-only, and fresh on each access; see [Working with ASTs](#working-with-asts).

For source edits, use Rollup's built-in code editor instead of adding `magic-string` as a dependency: request `{ codeEditor: true }` from [`this.parse`](#this-parse) or [`this.parseAndWalk`](#this-parseandwalk) when you already parse the code (which maps all node positions), or call [`this.createCodeEditor`](#this-createcodeeditor) for unparsed code. Return `map: codeEditor.generateMap()` after editing, or `map: null` if the transformation does not move code; see [Source Code Transformations](#source-code-transformations).

### Logging

Report warnings and diagnostic messages through [`this.warn`](#this-warn), [`this.info`](#this-info), and [`this.debug`](#this-debug) with a distinctive `pluginCode`, passing a function when constructing the log payload is expensive.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

## 属性 {#properties}

### name {#name}

|       |          |
| ----: | :------- |
| 类型: | `string` |

插件的名称，用于在警告和错误消息中标识插件。

### version {#version}

|       |          |
| ----: | :------- |
| 类型: | `string` |

插件的版本，用于插件间通信场景。

## 构建钩子 {#build-hooks}

为了与构建过程交互，你的插件对象包括“钩子”。钩子是在构建的各个阶段调用的函数。钩子可以影响构建的运行方式，提供关于构建的信息，或在构建完成后修改构建。有不同种类的钩子：

- `async`：该钩子也可以返回一个解析为相同类型的值的 Promise；否则，该钩子被标记为 `sync`。
- `first`：如果有多个插件实现此钩子，则钩子按顺序运行，直到钩子返回一个不是 `null` 或 `undefined` 的值。
- `sequential`：如果有多个插件实现此钩子，则所有这些钩子将按指定的插件顺序运行。如果钩子是 `async`，则此类后续钩子将等待当前钩子解决后再运行。
- `parallel`：如果有多个插件实现此钩子，则所有这些钩子将按指定的插件顺序运行。如果钩子是 `async`，则此类后续钩子将并行运行，而不是等待当前钩子。

除了函数之外，钩子也可以是对象。在这种情况下，实际的钩子函数（或 `banner/footer/intro/outro` 的值）必须指定为 `handler`。这允许你提供更多的可选属性，以改变或跳过钩子的执行：

- `order: "pre" | "post" | null`<br> 如果有多个插件实现此钩子，则可以先运行此插件（`"pre"`），最后运行此插件（`"post"`），或在用户指定的位置运行（没有值或 `null`）。

  ```js twoslash
  // ---cut-start---
  /** @returns {import('rollup').Plugin} */
  // ---cut-end---
  export default function resolveFirst() {
  	return {
  		name: 'resolve-first',
  		resolveId: {
  			order: 'pre',
  			handler(source) {
  				if (source === 'external') {
  					return { id: source, external: true };
  				}
  				return null;
  			}
  		}
  	};
  }
  ```

  如果有多个插件使用 `"pre"` 或 `"post"`，Rollup 将按用户指定的顺序运行它们。此选项可用于所有插件钩子。对于并行钩子，它会更改同步部分运行的顺序。

- `sequential: boolean`<br> 不要与其他插件的相同钩子并行运行此钩子。仅可用于 `parallel` 钩子。使用此选项将使 Rollup 等待所有先前插件的结果，然后执行插件钩子，然后再次并行运行剩余的插件。例如，当你有插件 `A`、`B`、`C`、`D`、`E`，它们都实现了相同的并行钩子，并且中间插件 `C` 具有 `sequential: true` 时，Rollup 将首先并行运行 `A + B`，然后单独运行 `C`，然后再次并行运行 `D + E`。

  当你需要在不同的 [`writeBundle`](#writebundle) 钩子中运行多个命令行工具并相互依赖时，这可能很有用（请注意，如果可能，建议在顺序 [`generateBundle`](#generatebundle) 钩子中添加/删除文件，这样更快，适用于纯内存构建，并允许其他内存构建插件查看文件）。你可以将此选项与 `order` 结合使用进行排序。

  ```js twoslash
  import path from 'node:path';

  // ---cut-start---
  /** @returns {import('rollup').Plugin} */
  // ---cut-end---
  export default function getFilesOnDisk() {
  	return {
  		name: 'getFilesOnDisk',
  		writeBundle: {
  			sequential: true,
  			order: 'post',
  			async handler({ dir }) {
  				const topLevelFiles = await this.fs.readdir(path.resolve(dir));
  				console.log(topLevelFiles);
  			}
  		}
  	};
  }
  ```

<<<<<<< HEAD
- `filter`<br> 仅当指定的过滤器返回真值时，才运行此插件钩子。这个属性只对 `resolveId`，`load`，`transform` 可用。`code` 过滤器只对 `transform` 钩子可用。`id` 过滤器，除了 `resolveId` 钩子，支持 [picomatch 模式](https://github.com/micromatch/picomatch#globbing-features)。
=======
- `filter`<br> Run this plugin hook only when the specified filter returns true. This property is only available for `resolveId`, `load`, `transform`. The `code` filter is only available for `transform` hook. The `id` filter supports [picomatch patterns](https://github.com/micromatch/picomatch#globbing-features) except for `resolveId` hook. For `load` and `transform`, the `id` filter is matched against the [`rawId`](#module-identity), i.e. the module id without encoded import attributes, while `resolveId` filters are matched against the import specifier. Use `options.attributes` in the handler to distinguish imports with different attributes. The `id` filter never matches virtual modules, i.e. ids that contain a `\0` character, so hooks that need to process them must omit the `id` filter and check the id in the handler instead. Relative `id` patterns for `load` and `transform` are resolved against the current working directory (`/` in the browser build), unless they start with `**`.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

  ```ts
  type StringOrRegExp = string | RegExp;
  type StringFilter<Value = StringOrRegExp> =
  	| MaybeArray<Value>
  	| {
  			include?: MaybeArray<Value>;
  			exclude?: MaybeArray<Value>;
  	  };

  interface HookFilter {
  	id?: StringFilter;
  	code?: StringFilter;
  }
  ```

  ```js twoslash
  /** @returns {import('rollup').Plugin} */
  // ---cut---
  export default function jsxAdditionalTransform() {
  	return {
  		name: 'jsxAdditionalTransform',
  		transform: {
  			filter: {
  				id: '*.jsx',
  				code: '<Custom'
  			},
  			handler(code) {
  				// transform <Custom /> here
  			}
  		}
  	};
  }
  ```

构建钩子在构建阶段运行，该阶段由 `rollup.rollup(inputOptions)` 触发。它们主要涉及在 Rollup 处理输入文件之前定位、提供和转换输入文件。构建阶段的第一个钩子是 [`options`](#options)，最后一个钩子始终是 [`buildEnd`](#buildend)。如果有构建错误，则在此之后将调用 [`closeBundle`](#closebundle)。

<style>
.legend-grid {
	display: grid;
	grid-template-columns: max-content max-content;
	grid-column-gap: 16px;
}

.legend-rect {
	display: inline-block;
	width: 16px;
	height: 16px;
	border-radius: 5px;
	border: 1px solid #000;
	vertical-align: middle;
	margin-right: 5px;
	background: #fff;
}
</style>

<div class="legend-grid">
	<div style="grid-column: 1; grid-row: 1">
		<span class="legend-rect" style="background: #ffb3b3"></span>parallel
	</div>
	<div style="grid-column: 1; grid-row: 2">
		<span class="legend-rect" style="background: #ffd2b3"></span>sequential
	</div>
	<div style="grid-column: 1; grid-row: 3">
		<span class="legend-rect" style="background: #fff2b3"></span>first
	</div>
	<div style="grid-column: 2; grid-row: 1">
		<span class="legend-rect" style="border-color: #000"></span>async
	</div>
	<div style="grid-column: 2; grid-row: 2">
		<span class="legend-rect" style="border-color: #f00"></span>sync
	</div>
</div>

```mermaid
flowchart TB
    classDef default fill:transparent, color:#000;
    classDef hook-parallel fill:#ffb3b3,stroke:#000;
    classDef hook-sequential fill:#ffd2b3,stroke:#000;
    classDef hook-first fill:#fff2b3,stroke:#000;
    classDef hook-sequential-sync fill:#ffd2b3,stroke:#f00;
    classDef hook-first-sync fill:#fff2b3,stroke:#f00;

	watchchange("watchChange"):::hook-parallel
	click watchchange "#watchchange" _parent

    closewatcher("closeWatcher"):::hook-parallel
	click closewatcher "#closewatcher" _parent

	buildend("buildEnd"):::hook-parallel
	click buildend "#buildend" _parent

    buildstart("buildStart"):::hook-parallel
	click buildstart "#buildstart" _parent

	load("load"):::hook-first
	click load "#load" _parent

	moduleparsed("moduleParsed"):::hook-parallel
	click moduleparsed "#moduleparsed" _parent

	options("options"):::hook-sequential
	click options "#options" _parent

	resolvedynamicimport("resolveDynamicImport"):::hook-first
	click resolvedynamicimport "#resolvedynamicimport" _parent

	resolveid("resolveId"):::hook-first
	click resolveid "#resolveid" _parent

	shouldtransformcachedmodule("shouldTransformCachedModule"):::hook-first
	click shouldtransformcachedmodule "#shouldtransformcachedmodule" _parent

	transform("transform"):::hook-sequential
	click transform "#transform" _parent

    options
    --> buildstart
    --> |each entry|resolveid
    .-> |external|buildend

    resolveid
    --> |non-external|load
    --> |not cached|transform
    --> moduleparsed
    .-> |no imports|buildend

    load
    --> |cached|shouldtransformcachedmodule
    --> |false|moduleparsed

    shouldtransformcachedmodule
    --> |true|transform

    moduleparsed
    --> |"each import()"|resolvedynamicimport
    --> |non-external|load

    moduleparsed
    --> |"each import\n(cached)"|load

    moduleparsed
    --> |"each import\n(not cached)"|resolveid

    resolvedynamicimport
    .-> |external|buildend

    resolvedynamicimport
    --> |unresolved|resolveid
```

此外，在监视模式下，[`watchChange`](#watchchange) 钩子可以在任何时候触发，以通知当前运行生成输出后将触发新的运行。另外，当监视器关闭时，[`closeWatcher`](#closewatcher) 钩子将被触发。

有关在输出生成阶段运行以修改生成的输出的钩子，请参见 [输出生成钩子](#output-generation-hooks)。

### buildEnd

|  |  |
| --: | :-- |
| 类型： | `(error?: Error) => void` |
| 类别： | async, parallel |
| 上一个钩子： | [`moduleParsed`](#moduleparsed)、[`resolveId`](#resolveid) 或 [`resolveDynamicImport`](#resolvedynamicimport) |
| 下一个钩子： | 输出生成阶段的 [`outputOptions`](#outputoptions)，因为这是构建阶段的最后一个钩子 |

在 Rollup 完成产物但尚未调用 `generate` 或 `write` 之前调用；也可以返回一个 Promise。如果在构建过程中发生错误，则将其传递给此钩子。

### buildStart

|              |                                                |
| -----------: | :--------------------------------------------- |
|       类型： | `(options: InputOptions) => void`              |
|       类别： | async, parallel                                |
| 上一个钩子： | [`options`](#options)                          |
| 下一个钩子： | 并行解析每个入口点的 [`resolveId`](#resolveid) |

在每个 `rollup.rollup` 构建上调用。当你需要访问传递给 `rollup.rollup()` 的选项时，建议使用此钩子，因为它考虑了所有 [`options`](#options) 钩子的转换，并且还包含未设置选项的正确默认值。

### closeWatcher

|  |  |
| --: | :-- |
| 类型： | `() => void` |
| 类别： | async, parallel |
| 上一个/下一个钩子： | 此钩子可以在构建和输出生成阶段的任何时候触发。如果是这种情况，则当前构建仍将继续，但永远不会触发新的 [`watchChange`](#watchchange) 事件 |

在观察器进程即将关闭时通知插件，以便可以关闭所有打开的资源。如果返回一个 Promise，则 Rollup 将在关闭进程之前等待 Promise 解决。输出插件无法使用此钩子。

### load

|  |  |
| --: | :-- |
<<<<<<< HEAD
| 类型： | `(id: string, options: Options) => LoadResult` |
| 类别： | async, first |
| 上一个钩子： | 已解析加载的 id 的 [`resolveId`](#resolveid) 或 [`resolveDynamicImport`](#resolvedynamicimport)。此外，此钩子可以通过调用 [`this.load`](#this-load) 来从插件钩子中的任何位置触发预加载与 id 对应的模块 |
| 下一个钩子： | 如果未使用缓存，或者没有具有相同 `code` 的缓存副本，则为 [`transform`](#transform)，否则为 [`shouldTransformCachedModule`](#shouldtransformcachedmodule) |
=======
| Type: | `(id: string, options: Options) => LoadResult` |
| Kind: | async, first |
| Previous: | [`resolveId`](#resolveid) or [`resolveDynamicImport`](#resolvedynamicimport) where the loaded id was resolved. Additionally, this hook can be triggered at any time from plugin hooks by calling [`this.load`](#this-load) to preload the module corresponding to an id |
| Next: | [`shouldTransformCachedModule`](#shouldtransformcachedmodule) if Rollup can reuse a cached transform, otherwise [`transform`](#transform) |
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

```typescript
type Options = {
	rawId: string;
	attributes: Record<string, string>;
};

type LoadResult = string | null | SourceDescription;

interface SourceDescription {
	code: string;
	map?: string | SourceMap;
	ast?: ast.Program;
	meta?: { [plugin: string]: any } | null;
	moduleSideEffects?: boolean | 'no-treeshake' | null;
	syntheticNamedExports?: boolean | string | null;
}
```

<<<<<<< HEAD
定义一个自定义加载器。`options.attributes` 包含导入此模块时使用的导入属性，由第一个解析此模块的 `resolveId` 钩子或第一个导入中存在的属性确定。返回 `null` 将推迟到其他 `load` 函数（最终是从文件系统加载的默认行为）。为了防止在某些情况下（例如，此钩子已经使用 [`this.parse`](#this-parse) 生成了 AST）产生额外的解析开销，此钩子可以选择返回一个 `{ code, ast, map }` 对象。`ast` 必须是一个标准的 ESTree AST，每个节点都有 `start` 和 `end` 属性。如果转换不移动代码，则可以通过将 `map` 设置为 `null` 来保留现有的源映射。否则，你可能需要生成源映射。请参阅 [源代码转换](#source-code-transformations) 部分。
=======
Defines a custom loader. `options.rawId` is the resolved id, while `options.attributes` contains the import attributes for this module. Together, `rawId` and `attributes` determine the unique module id that is passed as the first parameter to this hook. Returning `null` defers to other `load` functions (and eventually the default behavior of loading from the file system).

::: warning

CHANGED RECOMMENDATION In contrast to previous versions of Rollup, **it is no longer recommended to return an AST** from this hook even if you have already generated one. Rollup needs to convert the AST into its internal binary format before it can be used. This carries a significant performance cost. Instead, you should only return the code and let Rollup handle parsing internally.

:::

While this hook can optionally return an `ast` property, this should only be done in exceptional cases where you need a hand-crafted AST. Note also that it will only be considered if there are no `transform` hooks changing the code afterward. An `ast` must be a standard ESTree AST with `start` and `end` properties for each node. See [Working with ASTs](#working-with-asts) for important details about returning ASTs.

If the code is the result of a previous transformation that created a sourcemap, you can return it in the `map` property. In that case, it will become part of the sourcemap chain of the module and will allow debugging tools to map locations in the generated code to the original code. See the section on [source code transformations](#source-code-transformations).
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

如果 `moduleSideEffects` 返回 `false`，并且没有其他模块从该模块导入任何内容，则即使该模块具有副作用，该模块也不会包含在产物中。如果返回 `true`，则 Rollup 将使用其默认算法包含模块中具有副作用的所有语句（例如修改全局或导出变量）。如果返回 `"no-treeshake"`，则将关闭此模块的除屑优化，并且即使该模块为空，也将在生成的块之一中包含它。如果返回 `null` 或省略标志，则 `moduleSideEffects` 将由第一个解析此模块的 `resolveId` 钩子，[`treeshake.moduleSideEffects`](../configuration-options/index.md#treeshake-modulesideeffects) 选项或最终默认为 `true` 确定。`transform` 钩子可以覆盖此设置。

有关 `syntheticNamedExports` 选项的影响，请参见 [合成命名导出](#synthetic-named-exports)。如果返回 `null` 或省略标志，则 `syntheticNamedExports` 将由第一个解析此模块的 `resolveId` 钩子确定，或者最终默认为 `false`。`transform` 钩子可以覆盖此设置。

有关如何使用 `meta` 选项的 [自定义模块元数据](#custom-module-meta-data)。如果此钩子返回 `meta` 对象，则该对象将与 `resolveId` 钩子返回的任何 `meta` 对象浅合并。如果没有钩子返回 `meta` 对象，则默认为一个空对象。`transform` 钩子可以进一步添加或替换该对象的属性。

<<<<<<< HEAD
你可以使用 [`this.getModuleInfo`](#this-getmoduleinfo) 在此钩子中查找 `attributes`、`meta`、`moduleSideEffects` 和 `syntheticNamedExports` 的先前值。
=======
You can use [`this.getModuleInfo`](#this-getmoduleinfo) to find out the previous values of `rawId`, `attributes`, `meta`, `moduleSideEffects` and `syntheticNamedExports` inside this hook.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

### moduleParsed

|  |  |
| --: | :-- |
| 类型： | `(moduleInfo: ModuleInfo) => void` |
| 类别： | async，parallel |
| 上一个钩子： | [`transform`](#transform)，当前处理的文件已被转换 |
| 下一个钩子： | [`resolveId`](#resolveid) 和 [`resolveDynamicImport`](#resolvedynamicimport)，并行解析所有已发现的静态和动态导入，如果存在，否则调用 [`buildEnd`](#buildend)。 |

每次 Rollup 完全解析一个模块时，都会调用此钩子。有关传递给此钩子的信息，请参见 [`this.getModuleInfo`](#this-getmoduleinfo)。

<<<<<<< HEAD
与 [`transform`](#transform) 钩子不同，此钩子永远不会被缓存，可以用于获取有关缓存和其他模块的信息，包括 `meta` 属性的最终形状、`code` 和 `ast`。
=======
In contrast to the [`transform`](#transform) hook, this hook is never cached and can be used to get information about both cached and other modules, including the final shape of the `meta` property, the `code` and the `ast`. See [Working with ASTs](#working-with-asts) for important details about how Rollup generates and provides ASTs.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

此钩子将等待直到所有导入都已解析，以便 `moduleInfo.importedIds`、`moduleInfo.dynamicallyImportedIds`、`moduleInfo.importedIdResolutions` 和 `moduleInfo.dynamicallyImportedIdResolutions` 中的信息是完整且准确的。但是请注意，有关导入模块的信息可能不完整，因为可能稍后会发现其他导入者。如果需要此信息，请使用 [`buildEnd`](#buildend) 钩子。

### onLog

|  |  |
| --: | :-- |
| 类型： | `(level: LogLevel, log: RollupLog) => boolean \| null` |
| 类别： | sync, sequential |
| 上一个/下一个钩子： | 此钩子可以在任何时候触发。 |

请参阅 [`onLog`](../configuration-options/index.md#onlog) 选项以了解可用的 `Loglevel` 值和 `RollupLog` 类型。

此钩子是一个函数，它接收并过滤由 Rollup 和插件生成的日志和警告，然后将它们传递给 [`onLog`](../configuration-options/index.md#onlog) 选项或打印到控制台。

如果此钩子返回 `false`，日志将会被过滤。否则，日志将会传递给下一个插件的 `onLog` 钩子、`onLog` 选项或打印到控制台。插件还可以通过将日志传递给 [`this.error`](#this-error)、[`this.warn`](#this-warn)、[`this.info`](#this-info) 或 [`this.debug`](#this-debug) 并返回 `false` 来改变日志的级别或将日志转换为报错。请注意，与其他插件钩子不同，这些函数不会添加或更改日志的属性，例如插件名称。另外，由 `onLog` 钩子生成的日志不会再次传递给同一个插件的 `onLog` 钩子。如果另一个插件在其自己的 `onLog` 钩子中对这样的日志做出响应并生成了另一个日志，那么这个日志也不会传递给原始的 `onLog` 钩子。

```js twoslash
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function plugin1() {
	return {
		name: 'plugin1',
		buildStart() {
			this.info({ message: 'Hey', pluginCode: 'SPECIAL_CODE' });
		},
		onLog(level, log) {
			if (log.plugin === 'plugin1' && log.pluginCode === 'SPECIAL_CODE') {
				// 我们根据 code 将日志转换为警告。这些警告
				// 不会被传递回同一个插件，以避免无限循环，
				// 但其他插件仍然会接收到。
				this.warn(log);
				return false;
			}
		}
	};
}

// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function plugin2() {
	return {
		name: 'plugin2',
		onLog(level, log) {
			if (log.plugin === 'plugin1' && log.pluginCode === 'SPECIAL_CODE') {
				// 你也可以在这个钩子中修改日志
				log.meta = 'processed by plugin 2';
				// 这会把日志转换回“info”级别。如果这是对
				// 第一个插件的响应，为了避免无限循环，它将
				// 不会被传递回之前的插件。如果两个插件都处于
				// 激活状态，并且第二个插件位于第一个插件之后，
				// 则该日志将成为一个 info 级别的日志
				this.info(log);
				return false;
			}
		}
	};
}
```

与 [`options`](#options) 钩子类似，这个钩子没有访问大多数 [插件上下文](#plugin-context) 工具函数的权限，因为它可能在 Rollup 完全配置之前运行。唯一支持的属性是 [`this.meta`](#this-meta)，以及用于打印日志和报错的 [`this.error`](#this-error)、[`this.warn`](#this-warn)、[`this.info`](#this-info) 和 [`this.debug`](#this-debug)。

### options

|             |                                                   |
| ----------: | :------------------------------------------------ |
|       类型: | `(options: InputOptions) => InputOptions \| null` |
|       类别: | async，sequential                                 |
| 上一个钩子: | 这是构建阶段的第一个钩子                          |
| 下一个钩子: | [`buildStart`](#buildstart)                       |

替换或操作传递给 `rollup.rollup` 的选项对象。返回 `null` 不会替换任何内容。如果只需要读取选项，则建议使用 [`buildStart`](#buildstart) 钩子，因为该钩子可以访问所有 `options` 钩子的转换考虑后的选项。

如 [`onLog`](#onlog) 钩子一样，此钩子不具有大多数 [插件上下文](#plugin-context) 实用程序函数的访问权限，因为它可能在 Rollup 完全配置之前运行。唯一支持的属性是 [`this.meta`](#this-meta) 以及 [`this.error`](#this-error)、[`this.warn`](#this-warn)、[`this.info`](#this-info) 和 [`this.debug`](#this-debug) 用于记录和错误。

### resolveDynamicImport

|  |  |
| --- | --- |
| 类型： | `ResolveDynamicImportHook` |
| 类别： | async, first |
| 上一个钩子： | 导入文件的 [`moduleParsed`](#moduleparsed) 钩子 |
| 下一个钩子： | 如果钩子解析出尚未加载的 id，则为 [`load`](#load)，如果动态导入包含字符串并且未被钩子解析，则为 [`resolveId`](#resolveid)，否则为 [`buildEnd`](#buildend) |

```typescript
type ResolveDynamicImportHook = (
	specifier: string | ast.Expression,
	importer: string,
	options: {
		attributes: Record<string, string>;
		importerRawId: string;
		importerAttributes: Record<string, string>;
	}
) => ResolveIdResult;
```

::: tip

返回类型 **ResolveIdResult** 与 [`resolveId`](#resolveid) 钩子相同。

:::

为动态导入定义自定义解析器。返回 `false` 表示应将导入保留，不要传递给其他解析器，从而使其成为外部导入。与 [`resolveId`](#resolveid) 钩子类似，你还可以返回一个对象，将导入解析为不同的 id，同时将其标记为外部导入。

<<<<<<< HEAD
`attributes` 告诉你导入中存在哪些导入属性。即 `import("foo", {assert: {type: "json"}})` 将传递 `attributes: {type: "json"}`。

`importerAttributes` 表示导入模块的导入属性。
=======
`attributes` tells you which import attributes were present in the import. I.e. `import("foo", { with: { type: "json" } })` will pass along `attributes: {type: "json"}`.

`importerRawId` and `importerAttributes` are the raw id and import attributes of the importing module.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

如果动态导入作为字符串参数传递，则从此钩子返回的字符串将被解释为现有模块 id，而返回 `null` 将推迟到其他解析器，最终到达 `resolveId`。

如果动态导入未传递字符串作为参数，则此钩子可以访问原始 AST 节点以进行分析，并以以下方式略有不同：

- 如果所有插件都返回 `null`，则将导入视为 `external`，而不会产出警告。
- 如果返回字符串，则此字符串不会被解释为模块 id，而是用作导入参数的替换。插件有责任确保生成的代码有效。
- 要将此类导入解析为现有模块，仍然可以返回对象 `{id，external}`。

请注意，此钩子的返回值不会传递给 `resolveId`；如果需要访问静态解析算法，则可以在插件上下文中使用 [`this.resolve(source, importer)`](#this-resolve)。

### resolveId

|  |  |
| --: | :-- |
| 类型: | `ResolveIdHook` |
| 类别: | async, first |
| 上一个钩子: | 如果我们正在解析入口点，则为 [`buildStart`](#buildstart)，如果我们正在解析导入，则为 [`moduleParsed`](#moduleparsed)，否则作为 [`resolveDynamicImport`](#resolvedynamicimport) 的后备。此外，此钩子可以通过调用 [`this.emitFile`](#this-emitfile) 来在构建阶段的插件钩子中触发以产出入口点，或随时调用 [`this.resolve`](#this-resolve) 手动解析 id。 |
| 下一个钩子: | 如果尚未加载解析的 id，则为 [`load`](#load)，否则为 [`buildEnd`](#buildend)。 |

```typescript
type ResolveIdHook = (
	source: string,
	importer: string | undefined,
	options: {
		importerAttributes: Record<string, string>;
		importerRawId?: string;
		attributes: Record<string, string>;
		custom?: { [plugin: string]: any };
		isEntry: boolean;
	}
) => ResolveIdResult;

type ResolveIdResult = string | null | false | PartialResolvedId;

interface PartialResolvedId {
	id: string;
	external?: boolean | 'absolute' | 'relative';
	attributes?: Record<string, string>;
	meta?: { [plugin: string]: any } | null;
	moduleSideEffects?: boolean | 'no-treeshake' | null;
	resolvedBy?: string | null;
	syntheticNamedExports?: boolean | string | null;
}
```

定义一个自定义解析器。解析器可以用于定位第三方依赖项等。这里的 `source` 就是导入语句中的导入目标，例如：

```js
import { foo } from '../bar.js';
```

这个 source就是 `"../bar.js"`.

<<<<<<< HEAD
`importer` 是导入模块的解析完全后的 id。在解析入口点时，`importer` 通常为 `undefined`。这里的一个例外是通过 [`this.emitFile`](#this-emitfile) 生成的入口点，这里可以提供一个 `importer` 参数。

`importerAttributes` 是导入模块的导入属性。在解析入口点时，`importerAttributes` 通常为 `undefined`。
=======
The `importer` is the id of the importing module. When the importing module was itself imported with import attributes, this id is the composite id (see [Module identity](#module-identity)) and may contain an `?attributes=` suffix; in that case, use the `importerRawId` option below if you need the id without attributes. When resolving entry points, importer will usually be `undefined`. An exception here are entry points generated via [`this.emitFile`](#this-emitfile) as here, you can provide an `importer` argument.

The `importerAttributes` are the import attributes of the importing module. The `importerRawId` is the id of the importing module without its own import attributes. When resolving entry points, `importerRawId` will usually be `undefined` and `importerAttributes` will be an empty object.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

对于这些情况，`isEntry` 选项将告诉你我们正在解析用户定义的入口点、已产出的块，还是是否为 [`this.resolve`](#this-resolve) 上下文函数提供了 `isEntry` 参数。

例如，你可以将其用作为入口点定义自定义代理模块的机制。以下插件将所有入口点代理到注入 polyfill 导入的模块中。

```js twoslash
// 我们在 polyfill id 前面加上 \0，
// 以告诉其他插件不要尝试加载或转换它
const POLYFILL_ID = '\0polyfill';
const PROXY_SUFFIX = '?inject-polyfill-proxy';

// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function injectPolyfillPlugin() {
	return {
		name: 'inject-polyfill',
		async resolveId(source, importer, options) {
			if (source === POLYFILL_ID) {
				// 对于polyfill，必须始终考虑副作用
				// 否则使用
				// "treeshake.moduleSideEffects: false"
				// 这样可能会阻止包含polyfill
				return { id: POLYFILL_ID, moduleSideEffects: true };
			}
			if (options.isEntry) {
				// 决定实际的入口点是什么。
				const resolution = await this.resolve(source, importer, options);
				// 如果它不能被解析或是外部的，就返回它
				// 这样 Rollup 就可以显示一个错误
				if (!resolution || resolution.external) return resolution;
				// 在代理的加载钩子中，我们需要知道入口点是否有默认导出。
				// 然而，我们不再拥有完整的“resolution”对象，
				// 该对象可能包含来自其他插件的元数据，
				// 这些元数据仅在第一次加载时添加。
				// 因此，我们在此处触发加载
				const moduleInfo = await this.load(resolution);
				// 我们需要确保原始入口点中的副作用
				// 即使对于 treeshake.moduleSideEffects: false
				// 也要被考虑。
				// “moduleSideEffects”是 ModuleInfo 上的可写属性。
				moduleInfo.moduleSideEffects = true;
<<<<<<< HEAD
				// 重要的是，新的入口点不以 \0 开头
				// 并且与原始入口点具有相同的目录
				// 以避免破坏相对外部引用的生成。
				// 同时保留名称并仅在末尾添加一个“?query”
				// 确保 preserveModules
				// 为此入口点生成原始入口点名称。
				return `${resolution.id}${PROXY_SUFFIX}`;
=======
				// It is important that the new entry does not start with
				// \0 and has the same directory as the original one to not
				// mess up relative external import generation. Also
				// keeping the name and just adding a "?query" to the end
				// ensures that preserveModules will generate the original
				// entry name for this entry. We also give the proxy the
				// attributes of the resolved entry so that the load hook
				// can forward them to identify the entry module.
				return {
					attributes: resolution.attributes,
					id: `${resolution.id}${PROXY_SUFFIX}`
				};
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8
			}
			return null;
		},
		load(id, { attributes, rawId }) {
			if (id === POLYFILL_ID) {
				// 用实际的 polyfill 替换
				return "console.log('polyfill');";
			}
<<<<<<< HEAD
			if (id.endsWith(PROXY_SUFFIX)) {
				const entryId = id.slice(0, -PROXY_SUFFIX.length);
				// 我们知道 ModuleInfo.hasDefaultExport 是可靠的
				// 因为我们在 resolveId 中等待了 this.load
				const { hasDefaultExport } = this.getModuleInfo(entryId);
				let code =
					`import ${JSON.stringify(POLYFILL_ID)};` +
					`export * from ${JSON.stringify(entryId)};`;
				// 命名空间重新导出不会重新导出默认值
				// 因此我们需要特殊处理
=======
			// The id of a proxy for an entry with import attributes also
			// encodes those attributes, so we match on the raw id
			if (rawId.endsWith(PROXY_SUFFIX)) {
				const entryId = rawId.slice(0, -PROXY_SUFFIX.length);
				// We know ModuleInfo.hasDefaultExport is reliable because
				// we awaited this.load in resolveId
				const { hasDefaultExport } = this.getModuleInfo({
					attributes,
					rawId: entryId
				});
				// The proxy has the same import attributes as the entry,
				// which we need to forward to identify the entry module
				const entryIdWithAttributes = `${JSON.stringify(
					entryId
				)} with ${JSON.stringify(attributes)}`;
				let code =
					`import ${JSON.stringify(POLYFILL_ID)};` +
					`export * from ${entryIdWithAttributes};`;
				// Namespace reexports do not reexport default, so we need
				// special handling here
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8
				if (hasDefaultExport) {
					code += `export { default } from ${entryIdWithAttributes};`;
				}
				return code;
			}
			return null;
		}
	};
}
```

<<<<<<< HEAD
`attributes` 告诉你导入中存在哪些导入属性。例如，`import "foo" assert {type: "json"}` 将传递 `attributes: {type: "json}"`。
=======
`attributes` tells you which import attributes were present in the import. I.e. `import "foo" with { type: "json" }` will pass along `attributes: {type: "json"}`.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

如果返回 `null`，则会转而使用其他 `resolveId` 函数，最终使用默认的解析行为。如果返回 `false`，则表示 `source` 应被视为外部模块，不包含在产物中。如果这发生在相对导入中，则会像使用 `external` 选项时一样重新规范化 id。

如果返回一个对象，则可以将导入解析为不同的 id，同时将其从产物中排除。这使你可以将依赖项替换为外部依赖项，而无需用户手动通过 `external` 选项将它们挪到产物“之外” ：

```js twoslash
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function externalizeDependencyPlugin() {
	return {
		name: 'externalize-dependency',
		resolveId(source) {
			if (source === 'my-dependency') {
				return { id: 'my-dependency-develop', external: true };
			}
			return null;
		}
	};
}
```

如果 `external` 为 `true`，则绝对 id 将根据用户对 [`makeAbsoluteExternalsRelative`](../configuration-options/index.md#makeabsoluteexternalsrelative) 选项的选择转换为相对 id。可以通过传递 `external: "relative"` 来覆盖此选择，以始终将绝对 id 转换为相对 id，或者传递 `external: "absolute"` 来保持其为绝对 id。当返回一个对象时，相对的外部 id，即以 `./` 或 `../` 开头的 id，将 _不会_ 被内部转换为绝对 id 并在输出中转换回相对 id，而是不变地包含在输出中。如果你希望相对 id 被重新规范化和去重，请将绝对文件系统位置作为 `id` 返回，并选择 `external: "relative"`。

如果在解析模块 id 的第一个钩子中返回 `false` 且没有其他模块从此模块导入任何内容，则即使该模块具有副作用，该模块也不会被包含。如果返回 `true`，Rollup 将使用其默认算法来包含模块中具有副作用的所有语句（例如修改全局或导出变量）。如果返回 `"no-treeshake"`，则将关闭此模块的除屑，并且即使它为空，它也将包含在生成的块之一中。如果返回 `null` 或省略标志，则 `moduleSideEffects` 将由 [`treeshake.moduleSideEffects`](../configuration-options/index.md#treeshake-modulesideeffects) 选项确定或默认为 `true`。`load` 和 `transform` 钩子可以覆盖此选项。

可以在返回的对象中明确声明 `resolvedBy`。它将替换 [`this.resolve`](#this-resolve) 返回的相应字段。

<<<<<<< HEAD
如果你为 `attributes` 返回外部模块的值，则这将确定在生成 `"es"` 输出时如何呈现此模块的导入。例如，`{id: "foo", external: true, attributes: {type: "json"}}` 将导致此模块的导入显示为 `import "foo" assert {type: "json"}`。如果不传递值，则将使用 `attributes` 输入参数的值。传递一个空对象以删除任何断言。虽然 `attributes` 不影响产物模块的呈现，但它们仍然需要在模块的所有导入中保持一致，否则会产出警告。`load` 和 `transform` 钩子可以覆盖此选项。
=======
If you return a value for `attributes` for an external module, this will determine how imports of this module will be rendered when generating `"es"` output. E.g. `{id: "foo", external: true, attributes: {type: "json"}}` will cause imports of this module appear as `import "foo" with { type: "json" }`. For a plain `id`, returning `attributes` overrides the `attributes` input parameter, while omitting it uses those import attributes; pass an empty object to remove any attributes. For bundled modules, attributes are part of the module identity: importing the same resolved raw id with different attributes will create distinct modules with distinct module ids.

If `id` is a composite id like `moduleInfo.id` (see [Module identity](#module-identity)) or you return a `ResolvedImport`, Rollup extracts the raw id and encoded attributes and ignores any `rawId` property on the returned object. The encoded attributes take precedence over the `attributes` input parameter; if you also return `attributes`, they must match the encoded attributes, otherwise Rollup throws a `CONFLICTING_MODULE_ATTRIBUTES` error. To override the encoded attributes, return the raw id with the new attributes instead, e.g. `{ id: moduleInfo.rawId, attributes: { type: "json" } }`.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

有关 `syntheticNamedExports` 选项的影响，请参见 [synthetic named exports](#synthetic-named-exports)。如果返回 `null` 或省略标志，则 `syntheticNamedExports` 将默认为 `false`。`load` 和 `transform` 钩子可以覆盖此选项。

有关如何使用 `meta` 选项，请参见 [custom module meta-data](#custom-module-meta-data)。如果返回 `null` 或省略选项，则 `meta` 将默认为空对象。`load` 和 `transform` 钩子可以添加或替换此对象的属性。

<<<<<<< HEAD
注意，虽然 `resolveId` 将为模块的每个导入调用一次，并且因此可以多次解析为相同的 `id`，但是 `external`、`attributes`、`meta`、`moduleSideEffects` 或 `syntheticNamedExports` 的值只能在加载模块之前设置一次。原因是在此调用之后，Rollup 将继续使用该模块的 [`load`](#load) 和 [`transform`](#transform) 钩子，这些钩子可能会覆盖这些值，并且如果它们这样做，则应优先考虑。
=======
Note that while `resolveId` will be called for each import of a module and can therefore resolve to the same `id` many times, `id` and `attributes` together determine which module is loaded. Values for `external`, `meta`, `moduleSideEffects` or `syntheticNamedExports` can only be set once before the module is loaded. The reason is that after this call, Rollup will continue with the [`load`](#load) and [`transform`](#transform) hooks for that module that may override these values and should take precedence if they do so.

::: warning

Do not use `?attributes=` in your own module ids

Module ids that your plugin creates itself, e.g. for virtual modules returned from this hook, must not contain an `attributes` search parameter, as Rollup would mistake them for composite ids. See [Module identity](#module-identity) for details.

:::
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

当通过 [`this.resolve`](#this-resolve) 从插件触发此钩子时，可以向此钩子传递自定义选项对象。虽然此对象将不被修改，但插件应遵循添加具有对象的 `custom` 属性的约定，其中键对应于选项所针对的插件的名称。有关详细信息，请参见 [custom resolver options](#custom-resolver-options)。

在观察模式下或者明确使用缓存时，缓存模块的已解析导入也会从缓存中获取，而不是再次通过 `resolveId` 钩子进行确定。为了防止这种情况，你可以在 [`shouldTransformCachedModule`](#shouldtransformcachedmodule) 钩子中为该模块返回 `true`。这将从缓存中删除该模块及其导入解析，并再次调用 `transform` 和 `resolveId`。

### shouldTransformCachedModule

|  |  |
| --: | :-- |
<<<<<<< HEAD
| 类型: | `ShouldTransformCachedModuleHook` |
| 类别: | async, first |
| 上一个钩子: | [`load`](#load)，用于加载缓存文件并将其代码与缓存版本进行比较 |
| 下一个钩子: | 如果没有插件返回 `true`，则为 [`moduleParsed`](#moduleparsed)，否则为 [`transform`](#transform) |
=======
| Type: | `ShouldTransformCachedModuleHook` |
| Kind: | async, first |
| Previous: | [`load`](#load) where Rollup loads the current code and sourcemap |
| Next: | [`moduleParsed`](#moduleparsed) if no plugin returns `true`, otherwise [`transform`](#transform) |
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

```typescript
type ShouldTransformCachedModuleHook = (options: {
	ast: ast.LazyNode<ast.Program>;
	attributes: Record<string, string>;
	code: string;
	id: string;
	rawId: string;
	meta: { [plugin: string]: any };
	moduleSideEffects: boolean | 'no-treeshake';
	syntheticNamedExports: boolean | string;
}) => boolean | NullValue;
```

<<<<<<< HEAD
如果使用 Rollup 缓存（例如在观察模式下或通过 JavaScript API 明确使用），如果在 [`load`](#transform) 钩子之后，加载的 `code` 与缓存副本的代码相同，则 Rollup 将跳过模块的 [`transform`](#transform) 钩子。为了防止这种情况，插件可以实现此钩子并返回 `true`，以丢弃缓存副本并转换模块。
=======
If Rollup has a cached copy of a module (e.g. in watch mode or via the JavaScript API), it can reuse the transform when the loaded code matches. If a transform called [`this.getCombinedSourcemap()`](#this-getcombinedsourcemap), changes to the load sourcemap's mappings, sources, source contents, source root, or names also cause Rollup to run the transform again. Otherwise, Rollup can reuse the transform with the latest load sourcemap.

Rollup calls this hook only if it can reuse the cached transform. Plugins can return `true` to discard the cached copy and run [`transform`](#transform) again.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

此钩子还可用于查找已缓存的模块并访问其缓存的元信息。

如果插件没有返回布尔值，则 Rollup 将为其他插件触发此钩子，否则所有剩余的插件都将被跳过。

### transform

|  |  |
| --: | :-- |
| 类型: | `(code: string, id: string, options: Options) => TransformResult` |
| 类别: | async, sequential |
| 上一个钩子: | [`load`](#load)，用于加载当前处理的文件。如果使用缓存并且该模块有一个缓存副本，则为 [`shouldTransformCachedModule`](#shouldtransformcachedmodule)，如果插件为该钩子返回了 `true` |
| 下一个钩子: | [`moduleParsed`](#moduleparsed)，一旦文件已被处理和解析 |

```typescript
type Options = {
	rawId: string;
	attributes: Record<string, string>;
};

type TransformResult = string | null | Partial<SourceDescription>;

interface SourceDescription {
	code: string;
	map?: string | SourceMap;
	ast?: ast.Program;
	meta?: { [plugin: string]: any } | null;
	moduleSideEffects?: boolean | 'no-treeshake' | null;
	syntheticNamedExports?: boolean | string | null;
}
```

<<<<<<< HEAD
可以被用来转换单个模块。`options.attributes` 包含导入此模块时使用的导入属性，由第一个解析此模块的 `resolveId` 钩子或第一个导入中存在的属性确定。为了防止额外的解析开销，例如，这个钩子已经使用 [`this.parse`](#this-parse) 生成了一个 AST，这个钩子可以选择返回一个 `{ code, ast, map }` 对象。`ast` 必须是一个标准的 ESTree AST，每个节点都有 `start` 和 `end` 属性。如果转换不移动代码，你可以通过将 `map` 设置为 `null` 来保留现有的 sourcemaps。否则，你可能需要生成源映射。请参阅 [源代码转换](#source-code-transformations) 部分。

请注意，在观察模式下或明确使用缓存时，当重新构建时，此钩子的结果会被缓存，仅当模块的 `code` 发生更改或上次触发此钩子时添加了通过 `this.addWatchFile` 或 `this.emitFile` 添加的文件时，才会再次触发该模块的钩子。
=======
Can be used to transform individual modules. `options.rawId` is the resolved id, while `options.attributes` contains the import attributes for this module. Together, `rawId` and `attributes` determine the unique module id that is passed as the second parameter to this hook.

In TypeScript, annotate the plugin object with `Plugin` to type an async hook. If you define the `transform` function separately, use `NonNullable<Plugin['transform']>`. The `TransformHook` type does not accept promise returns.

```typescript
import type { Plugin } from 'rollup';

const transform: NonNullable<Plugin['transform']> = async code => code;

export default { name: 'example', transform } satisfies Plugin;
```

::: warning

CHANGED RECOMMENDATION In contrast to previous versions of Rollup, **it is no longer recommended to return an AST** from this hook even if you have already generated one. Rollup needs to convert the AST into its internal binary format before it can be used. This carries a significant performance cost. Instead, you should only return the code and let Rollup handle parsing internally.

:::

While this hook can optionally return an `ast` property, this should only be done in exceptional cases where you need a hand-crafted AST. Note also that it will only be considered if there are no other `transform` hooks changing the code afterward. An `ast` must be a standard ESTree AST with `start` and `end` properties for each node. See [Working with ASTs](#working-with-asts) for important details about returning ASTs.

If the transformation does not move code, you can preserve existing sourcemaps by setting `map` to `null`. Otherwise, you might need to generate the source map. See the section on [source code transformations](#source-code-transformations).

In watch mode or when using the cache explicitly, Rollup caches the result of this hook. Rollup can run the hook again when the loaded code changes, the load sourcemap changes as described in [`shouldTransformCachedModule`](#shouldtransformcachedmodule), or a file tracked with `this.addWatchFile` or `this.emitFile` changes.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

在所有其他情况下，将触发 [`shouldTransformCachedModule`](#shouldtransformcachedmodule) 钩子，该钩子可以访问缓存的模块。从 `shouldTransformCachedModule` 返回 `true` 将从缓存中删除该模块，并再次调用 `transform`。

你还可以使用返回值的对象形式来配置模块的其他属性。请注意，可能只返回属性而没有代码转换。

如果对于 `moduleSideEffects` 返回 `false`，并且没有其他模块从该模块导入任何内容，则即使该模块具有副作用，该模块也不会被包含。

如果返回 `true`，则 Rollup 将使用其默认算法，包括模块中具有副作用的所有语句（例如修改全局或导出变量）。

如果返回 `"no-treeshake"`，则将关闭此模块的除屑优化，并且即使为空，它也将包含在生成的块之一中。

如果返回 `null` 或省略标志，则 `moduleSideEffects` 将由加载此模块的 `load` 钩子、解析此模块的第一个 `resolveId` 钩子、[`treeshake.moduleSideEffects`](../configuration-options/index.md#treeshake-modulesideeffects) 选项或最终默认为 `true` 确定。

有关 `syntheticNamedExports` 选项的影响，请参见 [合成命名导出](#synthetic-named-exports)。如果返回 `null` 或省略标志，则 `syntheticNamedExports` 将由加载此模块的 `load` 钩子、解析此模块的第一个 `resolveId` 钩子、[`treeshake.moduleSideEffects`](../configuration-options/index.md#treeshake-modulesideeffects) 选项或最终默认为 `false` 确定。

有关如何使用 `meta` 选项，请参见 [自定义模块元数据](#custom-module-meta-data)。如果返回 `null` 或省略选项，则 `meta` 将由加载此模块的 `load` 钩子、解析此模块的第一个 `resolveId` 钩子或最终默认为空对象确定。

<<<<<<< HEAD
你可以使用 [`this.getModuleInfo`](#this-getmoduleinfo) 在此钩子中查找 `assertions`、`meta`、`moduleSideEffects` 和 `syntheticNamedExports` 的先前值。
=======
You can use [`this.getModuleInfo`](#this-getmoduleinfo) to find out the previous values of `rawId`, `attributes`, `meta`, `moduleSideEffects` and `syntheticNamedExports` inside this hook.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

### watchChange

|  |  |
| --: | :-- |
| 类型: | `watchChange: (id: string, change: {event: 'create' \| 'update' \| 'delete'}) => void` |
| 类别: | async, parallel |
| 上一个/下一个钩子: | 此钩子可以在构建和输出生成阶段的任何时候触发。如果是这种情况，则当前构建仍将继续，但会安排一个新的构建在当前构建完成后开始，从 [`options`](#options) 开始 |

每当 Rollup 在 `--watch` 模式下检测到监控文件发生变化时，会通知插件。如果当前正在运行构建，则在构建完成后调用此挂钩。每次有文件变化时都会被调用一次。如果返回一个 Promise，Rollup 将等待 Promise 解决后再安排另一次构建。此挂钩不能由输出插件使用。第二个参数包含变更事件的额外细节。如果您需要在文件发生变化时立即收到通知，可以使用配置选项 [`watch.onInvalidate`](../configuration-options/index.md#watch-oninvalidate)。

## 输出生成钩子 {#output-generation-hooks}

输出生成钩子可以提供有关生成的产物的信息并在构建完成后修改构建。它们的工作方式和类型与 [构建钩子](#build-hooks) 相同，但是对于每个调用 `bundle.generate(outputOptions)` 或 `bundle.write(outputOptions)`，它们都会单独调用。仅使用输出生成钩子的插件也可以通过输出选项传递，并且因此仅针对某些输出运行。

输出生成阶段的第一个钩子是 [`outputOptions`](#outputoptions)，最后一个钩子是 [`generateBundle`](#generatebundle)（如果通过 `bundle.generate(...)` 成功生成输出），[`writeBundle`](#writebundle)（如果通过 `bundle.write(...)` 成功生成输出），或 [`renderError`](#rendererror)（如果在输出生成期间的任何时候发生错误）。

<div class="legend-grid">
	<div style="grid-column: 1; grid-row: 1">
		<span class="legend-rect" style="background: #ffb3b3"></span>parallel
	</div>
	<div style="grid-column: 1; grid-row: 2">
		<span class="legend-rect" style="background: #ffd2b3"></span>sequential
	</div>
	<div style="grid-column: 1; grid-row: 3">
		<span class="legend-rect" style="background: #fff2b3"></span>first
	</div>
	<div style="grid-column: 2; grid-row: 1">
		<span class="legend-rect" style="border-color: #000"></span>async
	</div>
	<div style="grid-column: 2; grid-row: 2">
		<span class="legend-rect" style="border-color: #f00"></span>sync
	</div>
</div>

```mermaid
flowchart TB
    classDef default fill:transparent, color:#000;
    classDef hook-parallel fill:#ffb3b3,stroke:#000;
    classDef hook-sequential fill:#ffd2b3,stroke:#000;
    classDef hook-first fill:#fff2b3,stroke:#000;
    classDef hook-sequential-sync fill:#ffd2b3,stroke:#f00;
    classDef hook-first-sync fill:#fff2b3,stroke:#f00;

    augmentchunkhash("augmentChunkHash"):::hook-sequential-sync
    click augmentchunkhash "#augmentchunkhash" _parent

	banner("banner"):::hook-sequential
	click banner "#banner" _parent

	closebundle("closeBundle"):::hook-parallel
	click closebundle "#closebundle" _parent

	footer("footer"):::hook-sequential
	click footer "#footer" _parent

	generatebundle("generateBundle"):::hook-sequential
	click generatebundle "#generatebundle" _parent

	intro("intro"):::hook-sequential
	click intro "#intro" _parent

	outputoptions("outputOptions"):::hook-sequential-sync
	click outputoptions "#outputoptions" _parent

	outro("outro"):::hook-sequential
	click outro "#outro" _parent

	renderchunk("renderChunk"):::hook-sequential
	click renderchunk "#renderchunk" _parent

	renderdynamicimport("renderDynamicImport"):::hook-first-sync
	click renderdynamicimport "#renderdynamicimport" _parent

	rendererror("renderError"):::hook-parallel
	click rendererror "#rendererror" _parent

	renderstart("renderStart"):::hook-parallel
	click renderstart "#renderstart" _parent

	resolvefileurl("resolveFileUrl"):::hook-first-sync
	click resolvefileurl "#resolvefileurl" _parent

	resolveimportmeta("resolveImportMeta"):::hook-first-sync
	click resolveimportmeta "#resolveimportmeta" _parent

	writebundle("writeBundle"):::hook-parallel
	click writebundle "#writebundle" _parent


	outputoptions
	--> renderstart
	--> |each chunk|beforerenderdynamicimport

	afteraddons
	--> |each chunk|renderchunk

	augmentchunkhash
	--> generatebundle
	--> writebundle
	.-> closebundle

	subgraph generateChunks [" "]
	    direction TB
	    beforerenderdynamicimport(( ))
        ---> beforeresolveimportmeta(( ))
        ----> beforereaddons(( ))
        --> banner & footer & intro & outro
        --> afteraddons(( ))
        .-> |next chunk|beforerenderdynamicimport

	    beforerenderdynamicimport
        --> |"each import()"|renderdynamicimport
        --> beforerenderdynamicimport

    	beforeresolveimportmeta
    	--> |each import.meta.*|beforeimportmeta(( ))
    	--> |import.meta.url|resolvefileurl
    	--> afterresolveimportmeta(( ))

	    beforeimportmeta
	    --> |other|resolveimportmeta
	    --> afterresolveimportmeta

	    afterresolveimportmeta
	    --> beforeresolveimportmeta
	end

	renderchunk
    --> augmentchunkhash
    .-> |next chunk|renderchunk

	style generateChunks stroke-width:0px;

	rendererror
	.-> closebundle
```

此外，[`closeBundle`](#closebundle) 可以作为最后一个钩子调用，但是用户有责任手动调用 [`bundle.close()`](../javascript-api/index.md#rollup-rollup) 来触发此操作。CLI 将始终确保这一点。

### augmentChunkHash

|  |  |
| --: | :-- |
| 类型: | `(chunkInfo: RenderedChunk) => string` |
| 类别: | sync, sequential |
| 上一个钩子: | [`renderChunk`](#renderchunk) |
| 下一个钩子: | 如果还有其他需要处理的块，则为 [`renderChunk`](#renderchunk)，否则为 [`generateBundle`](#generatebundle) |

查看 [`renderChunk`](../plugin-development/index.md#renderchunk) 钩子以了解 `RenderedChunk` 类型。

可用于增加单个块的哈希值。为每个 Rollup 输出块调用。返回假值不会修改哈希值。如果返回真值，就会被传递给 [`hash.update`](https://nodejs.org/dist/latest-v12.x/docs/api/crypto.html#crypto_hash_update_data_inputencoding)。`RenderedChunk` 类型是 [`generateBundle`](#generatebundle) 中 `OutputChunk` 类型的简化版本，它不包括 `code` 和 `map`，并在文件名中使用哈希的占位符。

以下插件将使用当前时间戳使块 `foo` 的哈希无效：

```js twoslash
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function augmentWithDatePlugin() {
	return {
		name: 'augment-with-date',
		augmentChunkHash(chunkInfo) {
			if (chunkInfo.name === 'foo') {
				return Date.now().toString();
			}
		}
	};
}
```

### banner

|  |  |
| --: | :-- |
| 类型: | `string \| ((chunk: RenderedChunk) => string)` |
| 类别: | async, sequential |
| 上一个钩子: | [`resolveFileUrl`](#resolvefileurl) 用于每个 `import.meta.ROLLUP_FILE_URL_referenceId` 的使用和 [`resolveImportMeta`](#resolveimportmeta) 用于当前块中所有其他 `import.meta` 访问 |
| 下一个钩子: | 如果有下一个块中的动态导入表达式，则为 [`renderDynamicImport`](#renderdynamicimport)，否则为第一个块的 [`renderChunk`](#renderchunk) |

参见 [`output.banner/output.footer`](../configuration-options/index.md#output-banner-output-footer)。

### closeBundle

|  |  |
| --: | :-- |
| 类型: | `closeBundle: (error?: Error) => Promise<void> \| void` |
| 类别: | async，parallel |
| 上一个钩子: | 如果有构建错误，则为 [`buildEnd`](#buildend)，否则为调用 [`bundle.close()`](../javascript-api/index.md#rollup-rollup)，在这种情况下，这将是最后一个触发的钩子 |

可用于清理可能正在运行的任何外部服务。Rollup 的 CLI 将确保在每次运行后调用此钩子，但是 JavaScript API 的用户有责任在生成产物后手动调用 `bundle.close()`。因此，任何依赖此功能的插件都应在其文档中仔细提到这一点。

如果插件想要在监视模式下保留资源，则可以在此钩子中检查 [`this.meta.watchMode`](#this-meta) 并在 [`closeWatcher`](#closewatcher) 中执行必要的监视模式清理。

<<<<<<< HEAD
如果在构建过程或执行 `buildEnd` 钩子时发生错误，那么这个错误会作为第一个参数传递给这个钩子。如果 `closeBundle` 也抛出错误，Rollup 会报告先前的错误。如果构建成功后调用 `bundle.close()` 时 `closeBundle` 抛出错误，该错误仍会被报告。
=======
If an error occurs during build, the `buildEnd` hook or while generating or writing the output, it is passed to this hook as first argument. If `closeBundle` also throws an error, Rollup reports the earlier error. Errors from `closeBundle` are still reported when calling `bundle.close()` after a successful build.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

### footer

|  |  |
| --: | :-- |
| 类型: | `string \| ((chunk: RenderedChunk) => string)` |
| 类别: | async, sequential |
| 上一个钩子: | [`resolveFileUrl`](#resolvefileurl) 用于每个 `import.meta.ROLLUP_FILE_URL_referenceId` 的使用和 [`resolveImportMeta`](#resolveimportmeta) 用于当前块中所有其他 `import.meta` 访问 |
| 下一个钩子: | 如果有下一个块中的动态导入表达式，则为 [`renderDynamicImport`](#renderdynamicimport)，否则为第一个块的 [`renderChunk`](#renderchunk) |

参见 [`output.banner/output.footer`](../configuration-options/index.md#output-banner-output-footer)。

### generateBundle

|  |  |
| --: | :-- |
| 类型: | `(options: OutputOptions, bundle: { [fileName: string]: OutputAsset \| OutputChunk }, isWrite: boolean) => void` |
| 类别: | async, sequential |
| 上一个钩子: | [`augmentChunkHash`](#augmentchunkhash) |
| 下一个钩子: | [`writeBundle`](#writebundle) 如果输出是通过 `bundle.write(...)` 生成的，则为，否则这是输出生成阶段的最后一个钩子，并且可能再次跟随 [`outputOptions`](#outputoptions)，如果生成了另一个输出。 |

```typescript
interface OutputAsset {
	fileName: string;
	names: string[];
	needsCodeReference: boolean;
	originalFileNames: string[];
	source: string | Uint8Array;
	type: 'asset';
}

interface OutputChunk {
	code: string;
	dynamicImports: string[];
	exports: string[];
	facadeModuleId: string | null;
	facadeModuleRawId: string | null;
	facadeModuleAttributes: Record<string, string>;
	fileName: string;
	implicitlyLoadedBefore: string[];
	imports: string[];
	importedBindings: { [imported: string]: string[] };
	isDynamicEntry: boolean;
	isEntry: boolean;
	isImplicitEntry: boolean;
	map: SourceMap | null;
	modules: {
		[id: string]: {
			renderedExports: string[];
			removedExports: string[];
			renderedLength: number;
			originalLength: number;
			code: string | null;
			rawId: string;
			attributes: Record<string, string>;
		};
	};
	moduleIds: string[];
	name: string;
	preliminaryFileName: string;
	referencedFiles: string[];
	sourcemapFileName: string | null;
	type: 'chunk';
}
```

在 `bundle.generate()` 结束时或在 `bundle.write()` 写入文件之前立即调用。要在写入文件后修改文件，请使用 [`writeBundle`](#writebundle) 钩子。`bundle` 提供正在写入或生成的文件的完整列表以及它们的详细信息。

<<<<<<< HEAD
你可以通过在此钩子中从产物对象中删除它们来防止文件被产出。要产出其他文件，请使用 [`this.emitFile`](#this-emitfile) 插件上下文函数。
=======
As in [`this.getModuleInfo`](#this-getmoduleinfo), import and export names starting with `*` are listed with an additional `*` in `exports`, `importedBindings` and the `renderedExports` and `removedExports` of `modules`. This keeps them apart from `"*"` in `importedBindings`, which stands for the whole namespace, and from `"*"` followed by a module id in `exports`, which stands for an `export * from` that module. If that id starts with `*` or `\0`, there is a `\0` between the `"*"` and the id.

You can prevent files from being emitted by deleting them from the bundle object in this hook. To emit additional files, use the [`this.emitFile`](#this-emitfile) plugin context function.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

::: danger

不要直接将静态资源添加到产物中。这会绕过 Rollup 用于跟踪静态资源的内部机制。它还可能导致你的静态资源缺少 Rollup 在内部依赖的重要属性，因此你的插件可能会因为 Rollup 的小版本更新而出现问题。

相反，请始终使用 [`this.emitFile`](#this-emitfile)。

:::

### intro

|  |  |
| --: | :-- |
| 类型: | `string \| ((chunk: RenderedChunk) => string)` |
| 类别: | async, sequential |
| 上一个钩子: | [`resolveFileUrl`](#resolvefileurl) 用于每个 `import.meta.ROLLUP_FILE_URL_referenceId` 的使用和 [`resolveImportMeta`](#resolveimportmeta) 用于当前块中所有其他 `import.meta` 访问 |
| 下一个钩子: | 如果有下一个块中的动态导入表达式，则为 [`renderDynamicImport`](#renderdynamicimport)，否则为第一个块的 [`renderChunk`](#renderchunk) |

参见 [`output.intro/output.outro`](../configuration-options/index.md#output-intro-output-outro)。

### outputOptions

|  |  |
| --: | :-- |
| 类型: | `(outputOptions: OutputOptions) => OutputOptions \| null` |
| 类别: | sync, sequential |
| 上一个钩子: | 如果这是第一次生成输出，则为 [`buildEnd`](#buildend)，否则取决于先前生成的输出，可能是 [`generateBundle`](#generatebundle)、[`writeBundle`](#writebundle) 或 [`renderError`](#rendererror)。这是输出生成阶段的第一个钩子 |
| 下一个钩子: | [`renderStart`](#renderstart) |

替换或操作传递给 `bundle.generate()` 或 `bundle.write()` 的输出选项对象。返回 `null` 不会替换任何内容。如果你只需要读取输出选项，则建议使用 [`renderStart`](#renderstart) 钩子，因为此钩子在考虑所有 `outputOptions` 钩子的转换后可以访问输出选项。

### outro

|  |  |
| --: | :-- |
| 类型: | `string \| ((chunk: RenderedChunk) => string)` |
| 类别: | async, sequential |
| 上一个钩子: | [`resolveFileUrl`](#resolvefileurl) 用于每个 `import.meta.ROLLUP_FILE_URL_referenceId` 的使用和 [`resolveImportMeta`](#resolveimportmeta) 用于当前块中所有其他 `import.meta` 访问 |
| 下一个钩子: | 如果有下一个块中的动态导入表达式，则为 [`renderDynamicImport`](#renderdynamicimport)，否则为第一个块的 [`renderChunk`](#renderchunk) |

参见 [`output.intro/output.outro`](../configuration-options/index.md#output-intro-output-outro)。

### renderChunk

|  |  |
| --: | :-- |
| 类型: | `RenderChunkHook` |
| 类别: | async，sequential |
| 上一个钩子: | 上一个块的 [`banner`](#banner)，[`footer`](#footer)，[`intro`](#intro)，[`outro`](#outro) |
| 下一个钩子: | [`augmentChunkHash`](#augmentchunkhash) |

```typescript
type RenderChunkHook = (
	code: string,
	chunk: RenderedChunk,
	options: NormalizedOutputOptions,
	meta: { chunks: Record<string, RenderedChunk> }
) => { code: string; map?: SourceMapInput } | string | null;

interface RenderedChunk {
	dynamicImports: string[];
	exports: string[];
	facadeModuleId: string | null;
	facadeModuleRawId: string | null;
	facadeModuleAttributes: Record<string, string>;
	fileName: string;
	implicitlyLoadedBefore: string[];
	importedBindings: {
		[imported: string]: string[];
	};
	imports: string[];
	isDynamicEntry: boolean;
	isEntry: boolean;
	isImplicitEntry: boolean;
	moduleIds: string[];
	modules: {
		[id: string]: RenderedModule;
	};
	name: string;
	referencedFiles: string[];
	type: 'chunk';
}
```

可以用于转换单个块。对于每个 Rollup 输出块文件都会调用此函数。返回 `null` 将不应用任何转换。如果你在此钩子中更改了代码并希望支持源映射，则需要返回一个描述更改的`map`，请参见 [源代码转换](#source-code-transformations) 部分。

`chunk` 包含有关块的其他信息，使用与 [`generateBundle`](#generatebundle) 钩子相同的 `OutputChunk` 类型，但有以下区别：

- `code` 和 `map` 未设置。而是使用此钩子的 `code` 参数。
- 所有引用的块文件名将包含哈希占位符，而不是哈希。这包括 `fileName`，`imports`，`importedBindings`，`dynamicImports` 和 `implicitlyLoadedBefore`。当你在此钩子返回的代码中使用此类占位符文件名或其一部分时，Rollup 将在 `generateBundle` 之前将占位符替换为实际哈希，确保哈希反映了最终生成的块的实际内容，包括所有引用的文件哈希。

`chunk` 是可变的，此钩子中应用的更改将传播到其他插件和生成的产物中。这意味着如果你在此钩子中添加或删除导入或导出，则应更新 `imports`，`importedBindings` 和/或 `exports`。

`meta.chunks` 包含有关 Rollup 正在生成的所有块的信息，并允许你访问它们的 `RenderedChunk` 信息，这里同样用占位符替代了哈希值。这意味着你可以在此钩子中查看整个块图。

### renderDynamicImport

|  |  |
| --: | :-- |
| 类型: | `renderDynamicImportHook` |
| 类别: | sync, first |
| 上一个钩子: | 如果这是第一个块，则为 [`renderStart`](#renderstart)，否则为上一个块的 [`banner`](#banner)，[`footer`](#footer)，[`intro`](#intro)，[`outro`](#outro) |
| 下一个钩子: | 对于每个 `import.meta.ROLLUP_FILE_URL_referenceId` 的使用，为 [`resolveFileUrl`](#resolvefileurl)，对于当前块中所有其他访问`import.meta`，为 [`resolveImportMeta`](#resolveimportmeta) |

```typescript
type renderDynamicImportHook = (options: {
	customResolution: string | null;
	format: string;
	moduleId: string;
	moduleRawId: string;
	moduleAttributes: Record<string, string>;
	targetModuleId: string | null;
	targetModuleRawId: string | null;
	chunk: PreRenderedChunkWithFileName;
	targetChunk: PreRenderedChunkWithFileName | null;
	getTargetChunkImports: () => DynamicImportTargetChunk[] | null;
	targetModuleAttributes: Record<string, string>;
}) => { left: string; right: string } | null;

type PreRenderedChunkWithFileName = PreRenderedChunk & { fileName: string };

type DynamicImportTargetChunk =
	ImportedInternalChunk | ImportedExternalChunk;

interface ImportedInternalChunk {
	type: 'internal';
	fileName: string;
	resolvedImportPath: string;
	chunk: PreRenderedChunk;
}

interface ImportedExternalChunk {
	type: 'external';
	fileName: string;
	resolvedImportPath: string;
}
```

请参阅 [`chunkFileNames`](../configuration-options/index.md#output-chunkfilenames) 选项，以了解 `PreRenderedChunk` 类型的相关信息。

这个钩子函数提供了对动态导入渲染的精细控制，它通过替换导入表达式参数左侧（`import(`）和右（`)`）侧的代码实现这一功能。如果返回 `null`，则会降级到其他同类型的钩子函数，最终渲染出特定格式的默认值。

<<<<<<< HEAD
`format` 是渲染的输出格式，`moduleId` 是进行动态导入的模块的 id。如果导入可以被解析为内部或外部 id，那么 `targetModuleId` 将被设置为这个 id，`targetModuleAttributes` 将被设置为应用于此解析模块的导入属性，否则 `targetModuleId` 将是 `null`，`targetModuleAttributes` 将是一个空对象。如果动态导入包含了一个非字符串表达式，这个表达式被 [`resolveDynamicImport`](#resolvedynamicimport) 钩子函数解析为一个替换字符串，那么 `customResolution` 将包含那个字符串。`chunk` 和 `targetChunk` 分别提供了执行导入的块和被导入的块（目标块）的额外信息。`getTargetChunkImports` 返回一个数组，包含了被目标块导入的块。如果目标块未解析或是外部的，`targetChunk` 将为 null，`getTargetChunkImports` 也将返回 null。
=======
`format` is the rendered output format, `moduleId` the id of the module performing the dynamic import. `moduleRawId` is the same module id without import attributes, and `moduleAttributes` are the import attributes of the importing module. If the import could be resolved to an internal or external id, then `targetModuleId` will be set to this id, `targetModuleRawId` will be set to the target id without import attributes, and `targetModuleAttributes` will be set to the import attributes that were applied to this resolved module. Otherwise, `targetModuleId` and `targetModuleRawId` will be `null` and `targetModuleAttributes` will be an empty object. If the dynamic import contained a non-string expression that was resolved by a [`resolveDynamicImport`](#resolvedynamicimport) hook to a replacement string, then `customResolution` will contain that string. `chunk` and `targetChunk` provide additional information about the chunk performing the import and the chunk being imported (the target chunk), respectively. `getTargetChunkImports` returns an array containing chunks which are imported by the target chunk. If the target chunk is unresolved or external, `targetChunk` will be null and `getTargetChunkImports` will return null.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

`PreRenderedChunkWithFileName` 类型与 `PreRenderedChunk` 类型相同，只是多了一个 `fileName` 字段，这个字段包含了块的路径和文件名。如果块文件名格式包含了哈希，`fileName` 可能会包含一个占位符。

以下代码将使用自定义处理程序替换所有动态导入，添加 `import.meta.url` 作为第二个参数，以允许处理程序正确解析相对导入：

```js twoslash
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function dynamicImportPolyfillPlugin() {
	return {
		name: 'dynamic-import-polyfill',
		renderDynamicImport() {
			return {
				left: 'dynamicImportPolyfill(',
				right: ', import.meta.url)'
			};
		}
	};
}

// 输入
import('./lib.js');

// 输出
dynamicImportPolyfill('./lib.js', import.meta.url);
```

下一个插件将确保所有 `esm-lib` 的动态导入都被标记为外部模块，并保留为导入表达式，以便允许 CommonJS 构建在 Node 13+中导入 ES 模块，参见 Node 文档中的 [从 CommonJS 导入 ES 模块](https://nodejs.org/api/esm.html#esm_import_expressions)。

```js twoslash
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function retainImportExpressionPlugin() {
	return {
		name: 'retain-import-expression',
		resolveDynamicImport(specifier) {
			if (specifier === 'esm-lib') return false;
			return null;
		},
		renderDynamicImport({ targetModuleId }) {
			if (targetModuleId === 'esm-lib') {
				return {
					left: 'import(',
					right: ')'
				};
			}
		}
	};
}
```

当进行动态导入时，浏览器会获取并解析请求的模块。如果目标模块被发现有导入，并且这些导入还未被获取，浏览器需要进行更多的网络请求才能执行该模块。这将导致额外一轮网络往返的延迟。对于静态模块，Rollup 会提升转移依赖（[`hoistTransitiveDependencies`](../configuration-options/index.md#output-hoisttransitiveimports)），以防止这种情况发生。然而，目前还没有自动为动态导入执行依赖提升的操作。

以下的插件可以实现类似于动态导入预加载的功能：

```js twoslash
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function dynamicImportDependencyPreloader() {
	return {
		name: 'dynamic-import-dependency-preloader',
		renderDynamicImport({ getTargetChunkImports }) {
			const transitiveImports = getTargetChunkImports();
			if (transitiveImports && transitiveImports.length > 0) {
				const preload = getTargetChunkImports()
					.map(
						chunk => `\t/* preload */ import(${chunk.resolvedImportPath})`
					)
					.join(',\n');
				return {
					left: `(\n${preload},\n\timport(`,
					right: `)\n)`
				};
			} else {
				return null;
			}
		}
	};
}
```

<!-- prettier-ignore-start -->
```js
// input
import('./lib.js');

// output
(
	/* preload */ import('./dependency-1.js'),
	/* preload */ import('./dependency-2.js'),
	import('./lib.js')
);
```
<!-- prettier-ignore-end -->

请注意，当此钩子在非 ES 格式中重写动态导入时，不会生成任何交互代码以确保例如默认导出可用作 `.default`。插件有责任确保重写的动态导入返回一个 Promise，该 Promise 解析为适当的命名空间对象。

### renderError

|  |  |
| --: | :-- |
| 类型: | `(error: Error) => void` |
| 类别: | async, parallel |
| 上一个钩子: | [`renderStart`](#renderstart) 到 [`renderChunk`](#renderchunk) 中的任何一个钩子 |
| 下一个钩子: | 如果调用了此钩子，则输出生成阶段的最后一个钩子，并且如果生成了另一个输出，则可能再次跟随 [`outputOptions`](#outputoptions) |

当 rollup 在`bundle.generate()`或`bundle.write()`期间遇到错误时调用。将错误传递给此钩子。要在生成成功完成时得到通知，请使用`generateBundle`钩子。

如果 `renderError` 钩子自身执行失败，Rollup 会同时报告原始渲染错误和该钩子产生的错误。组合后的错误仍保留原始错误的 `code` 和插件元数据。

### renderStart

|  |  |
| --: | :-- |
| 类型: | `(outputOptions: OutputOptions, inputOptions: InputOptions) => void` |
| 类别: | async, parallel |
| 上一个钩子: | [`outputOptions`](#outputoptions) |
| 下一个钩子: | 对于第一个块中的每个动态导入表达式，跟随 [`renderDynamicImport`](#renderdynamicimport) |

每次调用 `bundle.generate()` 或 `bundle.write()` 时最初调用。要在生成完成时得到通知，请使用 `generateBundle` 和 `renderError` 钩子。这是建议使用的钩子，当你需要访问传递给 `bundle.generate()` 或 `bundle.write()` 的输出选项时，它会考虑所有 [`outputOptions`](#outputoptions) 钩子的转换，并且还包含未设置选项的正确默认值。它还接收传递给 `rollup.rollup()` 的输入选项，以便可以将可用作输出插件的插件（即仅使用 `generate` 阶段钩子的插件）访问它们。

### resolveFileUrl

|  |  |
| --: | :-- |
| 类型: | `ResolveFileUrlHook` |
| 类别: | sync, first |
| 上一个钩子: | 当前块中的每个动态导入表达式，跟随 [`renderDynamicImport`](#renderdynamicimport) |
| 下一个钩子: | 当前块的 [`banner`](#banner)，[`footer`](#footer)，[`intro`](#intro)，[`outro`](#outro) 并行处理 |

```typescript
type ResolveFileUrlHook = (options: {
	chunkId: string;
	fileName: string;
	format: InternalModuleFormat;
	moduleId: string;
	moduleRawId: string;
	moduleAttributes: Record<string, string>;
	referenceId: string;
	relativePath: string;
}) => string | NullValue;
```

允许自定义 Rollup 如何解析由插件通过 `this.emitFile` 产出的文件的 URL。默认情况下，Rollup 将生成代码 `import.meta.ROLLUP_FILE_URL_referenceId`，该代码应正确生成产出文件的绝对 URL，独立于输出格式和代码部署的主机系统。

<<<<<<< HEAD
为此，除了 CommonJS 和 UMD 之外的所有格式都假定它们在浏览器环境中运行，其中 `URL` 和 `document` 可用。如果失败或要生成更优化的代码，则可以使用此钩子自定义此行为。为此，可以使用以下信息：

- `attributes`：引用此文件的模块的导入属性。
- `chunkId`：引用此文件的块的 ID。如果块文件名包含哈希，则此 ID 将包含占位符。如果最终出现在生成的代码中，Rollup 将使用实际文件名替换此占位符。
- `fileName`：产出文件的路径和文件名，相对于 `output.dir`，没有前导的 `./`。同样，如果这是一个将在其名称中具有哈希的块，则它将包含占位符。
- `format`：呈现的输出格式。
- `moduleId`：引用此文件的原始模块的 ID。有助于有条件地以不同方式解析某些静态资源。
- `referenceId`：文件的引用 ID。
- `relativePath`：产出文件的路径和文件名，相对于引用该文件的块。此路径将不包含前导的 `./`，但可能包含前导的 `../`。
=======
In browsers, all formats except ES modules and SystemJS rely on `URL`, `document` and the document base URL for this, as described in [File URLs](#file-urls). In case that fails or to generate more optimized code, this hook can be used to customize this behaviour. To do that, the following information is available:

- `chunkId`: The id of the chunk this file is referenced from. If the chunk file name would contain a hash, this id will contain a placeholder instead. Rollup will replace this placeholder with the actual file name if it ends up in the generated code.
- `fileName`: The path and file name of the emitted file, relative to `output.dir` without a leading `./`. Again if this is a chunk that would have a hash in its name, it will contain a placeholder instead.
- `format`: The rendered output format.
- `moduleId`: The id of the original module this file is referenced from. Useful for conditionally resolving certain assets differently.
- `moduleRawId`: The id of the original module without import attributes.
- `moduleAttributes`: The import attributes of the module that references this file.
- `referenceId`: The reference id of the file.
- `relativePath`: The path and file name of the emitted file, relative to the chunk the file is referenced from. This will path will contain no leading `./` but may contain a leading `../`.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

以下插件将始终相对于当前文档解析所有文件：

```js twoslash
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function resolveToDocumentPlugin() {
	return {
		name: 'resolve-to-document',
		resolveFileUrl({ fileName }) {
			return `new URL('${fileName}', document.baseURI).href`;
		}
	};
}
```

### resolveImportMeta

|  |  |
| --: | :-- |
<<<<<<< HEAD
| 类型: | `(property: string \| null, {attributes: Record<string, string>, chunkId: string, moduleId: string, format: string}) => string \| null` |
| 类别: | sync, first |
| 上一个钩子: | 当前块中每个动态导入表达式的 [`renderDynamicImport`](#renderdynamicimport) |
| 下一个钩子: | 当前块的 [`banner`](#banner), [`footer`](#footer), [`intro`](#intro), [`outro`](#outro) 并行处理 |
=======
| Type: | `(property: string \| null, {chunkId: string, moduleId: string, moduleRawId: string, moduleAttributes: Record<string, string>, format: string}) => string \| null` |
| Kind: | sync, first |
| Previous: | [`renderDynamicImport`](#renderdynamicimport) for each dynamic import expression in the current chunk |
| Next: | [`banner`](#banner), [`footer`](#footer), [`intro`](#intro), [`outro`](#outro) in parallel for the current chunk |
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

允许自定义 Rollup 如何处理 `import.meta` 和 `import.meta.someProperty`，特别是 `import.meta.url`。在 ES 模块中，`import.meta` 是一个对象，`import.meta.url` 包含当前模块的 URL，例如在浏览器中为`http://server.net/bundle.js`，在 Node 中为`file:///path/to/bundle.js`。

<<<<<<< HEAD
默认情况下，对于除 ES 模块以外的格式，Rollup 将 `import.meta.url` 替换为尝试匹配此行为的代码，返回当前块的动态 URL。请注意，除 CommonJS 和 UMD 之外的所有格式都假定它们在浏览器环境中运行，其中`URL`和`document`可用。对于其他属性，`import.meta.someProperty`

这种行为可以通过这个钩子进行更改，包括 ES 模块。对于每个 `import.meta<.someProperty>` 的出现，都会调用这个钩子，并传入属性的名称或者如果直接访问 `import.meta` 则为 `null`。`attributes` 参数包含模块的导入属性。例如，以下代码将使用原始模块相对路径到当前工作目录的解析 `import.meta.url`，并在运行时再次将此路径解析为当前文档的基本 URL：
=======
By default, for all formats except ES modules, Rollup replaces `import.meta.url` with code that attempts to match this behaviour by returning the dynamic URL of the current chunk: the loader-provided `module.meta.url` for SystemJS, `module.uri` resolved against the document base URL for AMD, or the URL of the current script or the document base URL for `iife`, `umd` and CommonJS output in browsers. The caveats described in [File URLs](#file-urls) apply to `iife`, `umd` and CommonJS and, whenever the AMD loader returns relative module URLs (the RequireJS default), to AMD as well. For other properties, `import.meta.someProperty` is replaced with `undefined` while `import.meta` is replaced with an object containing a `url` property.

This behaviour can be changed—also for ES modules—via this hook. For each occurrence of `import.meta<.someProperty>`, this hook is called with the name of the property or `null` if `import.meta` is accessed directly. The `moduleAttributes` parameter contains the import attributes of the module, while `moduleRawId` contains its id without import attributes. For example, the following code will resolve `import.meta.url` using the relative path of the original module to the current working directory and again resolve this path against the base URL of the current document at runtime:
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

```js twoslash
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function importMetaUrlCurrentModulePlugin() {
	return {
		name: 'import-meta-url-current-module',
		resolveImportMeta(property, { moduleId }) {
			if (property === 'url') {
				return `new URL('${path.relative(
					process.cwd(),
					moduleId
				)}', document.baseURI).href`;
			}
			return null;
		}
	};
}
```

如果`chunkId`包含哈希值，它将包含一个占位符。如果此占位符出现在生成的代码中，Rollup 将用实际的块哈希值替换它。

### writeBundle

|  |  |
| --: | :-- |
| 类型: | `(options: OutputOptions, bundle: { [fileName: string]: OutputAsset \| OutputChunk }) => void` |
| 类别: | async, parallel |
| 上一个钩子: | [`generateBundle`](#generatebundle) |
| 下一个钩子: | 如果调用了它，则是输出生成阶段的最后一个钩子，并且如果生成了另一个输出，则可能再次跟随 [`outputOptions`](#outputoptions) |

仅在 `bundle.write()` 结束时调用，一旦所有文件都已写入。与 [`generateBundle`](#generatebundle) 钩子类似，`bundle` 提供正在写入的所有文件的完整列表以及它们的详细信息。

## 插件上下文 {#plugin-context}

可以通过 `this` 从大多数[钩子](#build-hooks)中访问一些实用函数和信息位：

### this.addWatchFile

|       |                        |
| ----: | :--------------------- |
| 类型: | `(id: string) => void` |

添加额外的文件以在监视模式下监视，以便更改这些文件将触发重建。`id` 可以是文件或目录的绝对路径，也可以是相对于当前工作目录的路径。此上下文函数可以在所有插件钩子中使用，除了 `closeBundle`。但是，如果 [`watch.skipWrite`](../configuration-options/index.md#watch-skipwrite) 设置为 `true`，则在 [输出生成钩子](#output-generation-hooks) 中使用它将不起作用。

需要注意的是，当想要输出与已存在的文件对应的资源时，建议你在调用 [`this.emitFile`](#this-emitfile) 时设置 `originalFileName` 属性，因为这样不仅可以监视文件的变化，还可以让其他插件能够透明地处理这个连接。

**注意**：通常在监视模式下，为了提高重建速度，`transform` 钩子只会在给定模块的内容实际更改时触发。从 `transform` 钩子中使用 `this.addWatchFile` 将确保如果监视的文件更改，则也将重新评估此模块的 `transform` 钩子。

通常建议从依赖于监视文件的钩子中使用 `this.addWatchFile`。

### this.createCodeEditor

|       |                                |
| ----: | :----------------------------- |
| Type: | `(code: string) => CodeEditor` |

Creates a [`CodeEditor`](#this-parse) for code that Rollup did not parse, e.g. to transform a string that is not JavaScript or to edit a few known positions without an AST. It supports the same editing methods as the editors of [`this.parse`](#this-parse). As there are no AST positions, unedited code is mapped at the start of every word and at every non-word character, so positions inside a word resolve to its start. The maps never contain sourcemap scopes, so a module whose bottom-most map is generated this way has no scopes in the bundle.

When you already have an AST, prefer the `codeEditor` option of [`this.parse`](#this-parse) or [`this.parseAndWalk`](#this-parseandwalk): those editors map the positions of all AST nodes and can add scopes, so their maps are smaller and cheaper to generate.

```js twoslash
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function plugin() {
	return {
		name: 'generated-comment',
		transform(code) {
			const codeEditor = this.createCodeEditor(code);
			codeEditor.prepend('/* @generated */\n');
			return { code: codeEditor.toString(), map: codeEditor.generateMap() };
		}
	};
}
```

### this.debug

|  |  |
| --: | :-- |
| 类型: | `(log: string \| RollupLog \| (() => RollupLog \| string), position?: number \| { column: number; line: number }) => void` |

该选项会生成 `"debug"` 日志，详见 [`this.warn`](#this-warn)。Rollup 会自动为调试日志添加 `code: "PLUGIN_LOG"`。请确保为这些日志添加一个独特的 `pluginCode` 以便后续进行筛选。

只有当 [`logLevel`](../configuration-options/index.md#loglevel) 选项被显式设置为 `"debug"` 时，这些日志才会被处理，否则不会有任何操作。因此，鼓励在插件中添加有用的调试日志，以帮助发现问题，但默认情况下它们将不被展示。如果需要进行大量计算来生成日志，请确保使用函数形式，以便只在实际处理日志时再执行这些计算。

```js twoslash
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function plugin() {
	return {
		name: 'test',
		transform(code, id) {
			this.debug(
				() =>
					`transforming ${id},\n` +
					`module contains, ${code.split('\n').length} lines`
			);
		}
	};
}
```

### this.emitFile

|  |  |
| --: | :-- |
| 类型: | `(emittedFile: EmittedChunk \| EmittedPrebuiltChunk \| EmittedAsset) => string` |

```typescript
interface EmittedChunk {
	type: 'chunk';
	id: UniqueModuleId;
	attributes?: Record<string, string>;
	name?: string;
	fileName?: string;
	implicitlyLoadedAfterOneOf?: UniqueModuleId[];
	importer?: UniqueModuleId;
	preserveSignature?: 'strict' | 'allow-extension' | 'exports-only' | false;
}

interface EmittedPrebuiltChunk {
	type: 'prebuilt-chunk';
	fileName: string;
	code: string;
	exports?: string[];
	map?: SourceMap;
}

interface EmittedAsset {
	type: 'asset';
	name?: string;
	needsCodeReference?: boolean;
	originalFileName?: string;
	fileName?: string;
	source?: string | Uint8Array;
}
```

产出一个包含在生成产物中的新文件，并返回一个 `referenceId`，可以在各种地方使用它来引用生成的文件。你可能会产出代码块、预构建的代码块或者资源文件。

<<<<<<< HEAD
当生成代码块或者资源文件时，可以提供 `name` 或者 `fileName`。如果提供了 `fileName`，它将不会被修改，而是直接作为生成文件的名称，如果这样会导致冲突，则会抛出错误。否则，如果提供了 `name`，它将被用作对应的 [`output.chunkFileNames`](../configuration-options/index.md#output-chunkfilenames) 或者 [`output.assetFileNames`](../configuration-options/index.md#output-assetfilenames) 模式中的 `[name]` 的替换，可能会在文件名的末尾添加一个唯一的数字，以避免冲突。如果既没有提供 `name` 也没有提供 `fileName`，则会使用默认名称。预构建的代码块必须始终有一个 `fileName`。
=======
The `UniqueModuleId` type is defined in [`this.getModuleInfo`](#this-getmoduleinfo).

When emitting chunks or assets, either a `name` or a `fileName` can be supplied. If a `fileName` is provided, it will be used unmodified as the name of the generated file, throwing an error if this causes a conflict. Otherwise, if a `name` is supplied, this will be used as substitution for `[name]` in the corresponding [`output.chunkFileNames`](../configuration-options/index.md#output-chunkfilenames) or [`output.assetFileNames`](../configuration-options/index.md#output-assetfilenames) pattern, possibly adding a unique number to the end of the file name to avoid conflicts. If neither a `name` nor `fileName` is supplied, a default name will be used. Prebuilt chunks must always have a `fileName`.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

你可以通过 `import.meta.ROLLUP_FILE_URL_referenceId`（返回一个字符串）或 `import.meta.ROLLUP_FILE_URL_OBJ_referenceId`（返回一个 URL 对象），在任何由 [`load`](#load) 或 [`transform`](#transform) 插件钩子返回的代码中引用生成的文件的 URL。有关更多详细信息和示例，请参见 [File URL](#file-urls)。

替换 `import.meta.ROLLUP_FILE_URL_referenceId` 的生成代码可以通过 [`resolveFileUrl`](#resolvefileurl) 插件钩子进行自定义。你也可以使用 [`this.getFileName(referenceId)`](#this-getfilename) 在文件名可用时确定文件名。如果没有显式设置文件名，则

- 资源文件名从 [`renderStart`](#renderstart) 钩子开始可用。对于稍后生成的资源，文件名将在生成资源后立即可用。
- 不包含哈希的代码块文件名在 `renderStart` 钩子后创建代码块后立即可用。
- 如果代码块文件名包含哈希，则在 [`generateBundle`](#generatebundle) 之前的任何钩子中使用 `getFileName` 将返回一个包含占位符而不是实际名称的名称。如果你在 [`renderChunk`](#renderchunk) 中转换的代码块中使用了这个文件名或其中的部分，Rollup 将在 `generateBundle` 之前用实际哈希替换占位符，确保哈希反映最终生成的代码块的实际内容，包括所有引用的文件哈希。

<<<<<<< HEAD
如果 `type` 是 `chunk`，则会生成一个以给定模块 `id` 为入口点的新代码块。为了解析它，`id` 将通过构建钩子传递，就像常规入口点一样，从 [`resolveId`](#resolveid) 开始。如果提供了`importer`，它将作为 `resolveId` 的第二个参数，并且对于正确解析相对路径非常重要。如果没有提供它，路径将相对于当前工作目录解析。如果提供了 `preserveSignature` 的值，它将覆盖 [`preserveEntrySignatures`](../configuration-options/index.md#preserveentrysignatures) 的值。
=======
If the `type` is _`chunk`_, then this emits a new chunk with the given module `id` as entry point. The `id` can be a plain module id, a composite id like `moduleInfo.id` or an object with `rawId` and `attributes` (see [Module identity](#module-identity)). The `attributes` property is used as the entry module's import attributes. If the `id` specifies attributes, i.e. it is a composite id or an object with an `attributes` property, its raw id is resolved with those attributes and the `attributes` property must either be omitted or match them, otherwise Rollup throws a `CONFLICTING_MODULE_ATTRIBUTES` error. To resolve it, the `id` will be passed through build hooks just like regular entry points, starting with [`resolveId`](#resolveid). If an `importer` is provided, this acts as the second parameter of `resolveId` and is important to properly resolve relative paths. The `importer` can be a module id string or an object with `rawId` and `attributes`. If it is not provided, paths will be resolved relative to the current working directory. If a value for `preserveSignature` is provided, this will override [`preserveEntrySignatures`](../configuration-options/index.md#preserveentrysignatures) for this particular chunk.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

这不会导致图中出现重复的模块，而是如果必要的话，现有的代码块将被拆分或创建一个带有重新导出的外观代码块。具有指定 `fileName` 的代码块将始终生成单独的代码块，而其他生成的代码块可能会与现有的代码块进行去重，即使 `name` 不匹配。如果这样的代码块没有被去重，将使用 [`output.chunkFileNames`](../configuration-options/index.md#output-chunkfilenames) 名称模式。

<<<<<<< HEAD
默认情况下，Rollup 假定生成的代码块独立于其他入口点执行，甚至可能在任何其他代码执行之前执行。这意味着如果生成的代码块与现有入口点共享依赖关系，Rollup 将为这些入口点之间共享的依赖项创建一个额外的代码块。提供一个非空的模块 id 数组作为 `implicitlyLoadedAfterOneOf` 的值将改变这种行为，通过为 Rollup 提供额外的信息，在某些情况下防止这种情况发生。这些 id 将像 `id` 属性一样被解析，如果提供了 `importer` 属性，则会尊重它。现在，Rollup 将假定生成的代码块仅在已经执行了至少一个导致 `implicitlyLoadedAfterOneOf` 中的一个 id 被加载的入口点时才会执行，创建与通过动态导入从 `implicitlyLoadedAfterOneOf` 中的模块到达新生成的代码块时相同的代码块。下面是一个使用此功能创建简单 HTML 文件的示例，其中包含多个脚本，创建优化的代码块以遵守它们的执行顺序：
=======
By default, Rollup assumes that emitted chunks are executed independent of other entry points, possibly even before any other code is executed. This means that if an emitted chunk shares a dependency with an existing entry point, Rollup will create an additional chunk for dependencies that are shared between those entry points. Providing a non-empty array of module ids for `implicitlyLoadedAfterOneOf` will change that behaviour by giving Rollup additional information to prevent this in some cases. Those ids can be strings or `{ rawId, attributes }` objects and will be resolved the same way as the `id` property, respecting the `importer` property if it is provided. Rollup will now assume that the emitted chunk is only executed if at least one of the entry points that lead to one of the ids in `implicitlyLoadedAfterOneOf` being loaded has already been executed, creating the same chunks as if the newly emitted chunk was only reachable via dynamic import from the modules in `implicitlyLoadedAfterOneOf`. Here is an example that uses this to create a simple HTML file with several scripts, creating optimized chunks to respect their execution order:
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

<!-- prettier-ignore-start -->
```js twoslash
// rollup.config.js
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function generateHtmlPlugin() {
// ---cut-start---
	/** @type {string} */
// ---cut-end---
	let ref1;
// ---cut-start---
	/** @type {string} */
// ---cut-end---
	let ref2;
// ---cut-start---
	/** @type {string} */
// ---cut-end---
	let ref3;
	return {
		name: 'generate-html',
		buildStart() {
			ref1 = this.emitFile({
				type: 'chunk',
				id: 'src/entry1'
			});
			ref2 = this.emitFile({
				type: 'chunk',
				id: 'src/entry2',
				implicitlyLoadedAfterOneOf: ['src/entry1']
			});
			ref3 = this.emitFile({
				type: 'chunk',
				id: 'src/entry3',
				implicitlyLoadedAfterOneOf: ['src/entry2']
			});
		},
		generateBundle() {
			this.emitFile({
				type: 'asset',
				fileName: 'index.html',
				source: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>Title</title>
         </head>
        <body>
          <script src="${this.getFileName(ref1)}" type="module"></script>
          <script src="${this.getFileName(ref2)}" type="module"></script>
          <script src="${this.getFileName(ref3)}" type="module"></script>
        </body>
        </html>`
			});
		}
	};
}

// ---cut-start---
/** @returns {import('rollup').RollupOptions} */
// ---cut-end---
export default {
	input: [],
	preserveEntrySignatures: false,
	plugins: [generateHtmlPlugin()],
	output: {
		format: 'es',
		dir: 'dist'
	}
};
```
<!-- prettier-ignore-end -->

如果没有动态导入，这将创建三个块，其中第一个块包含 `src/entry1` 的所有依赖项，第二个块仅包含 `src/entry2` 的依赖项，这些依赖项不包含在第一个块中，并从第一个块中导入它们，第三个块也是同样的情况。

请注意，即使在 `implicitlyLoadedAfterOneOf` 中可以使用任何模块 ID，如果这样的 ID 不能与块唯一关联，例如因为 `id` 不能从现有的静态入口点隐式或显式地到达，或者因为文件被完全剪枝，Rollup 也会抛出错误。只使用入口点，无论是用户定义的还是先前产出的块，都将始终起作用。

如果 `type` 是 `prebuilt-chunk`，则它会产出一个具有由 `code` 参数提供的固定内容的块。目前，也需要 `fileName` 来提供块的名称。如果它导出一些变量，我们应该通过可选的 `exports` 列出这些变量。通过 `map` 我们可以提供一个对应于 `code` 的源映射。

要在导入中引用预构建的块，我们需要在 [`resolveId`](#resolveid) 钩子中将 "module" 标记为外部，因为预构建的块不是模块图的一部分。相反，它们的行为类似于具有块元数据的资源：

```js twoslash
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function emitPrebuiltChunkPlugin() {
	return {
		name: 'emit-prebuilt-chunk',
		resolveId(source) {
			if (source === './my-prebuilt-chunk.js') {
				return {
					id: source,
					external: true
				};
			}
		},
		buildStart() {
			this.emitFile({
				type: 'prebuilt-chunk',
				fileName: 'my-prebuilt-chunk.js',
				code: 'export const foo = "foo"',
				exports: ['foo']
			});
		}
	};
}
```

然后你可以在你的代码中引用预构建的块：

```js
import { foo } from './my-prebuilt-chunk.js';
```

目前，产出预构建的块是一个基本功能。期待你的反馈。

<<<<<<< HEAD
如果 `type` 是 _`asset`_，则它会产出一个具有给定 `source` 作为内容的任意新文件。可以通过 [`this.setAssetSource(referenceId, source)`](#this-setassetsource) 推迟设置 `source` 到稍后的时间，以便在构建阶段引用文件，同时在生成阶段为每个输出单独设置源。具有指定 `fileName` 的资源将始终生成单独的文件，而其他产出的资源可能会与现有资源进行去重，即使 `name` 不匹配。如果这样的资源没有被去重，则会使用 [`output.assetFileNames`](../configuration-options/index.md#output-assetfilenames) 名称模式。
=======
If the `type` is _`asset`_, then this emits an arbitrary new file with the given `source` as content. It is possible to defer setting the `source` via [`this.setAssetSource(referenceId, source)`](#this-setassetsource) to a later time to be able to reference a file during the build phase while setting the source separately for each output during the generate phase. Assets with a specified `fileName` will always generate separate files while other emitted assets may be deduplicated with existing assets if they have the same source even if the `name` does not match. If an asset without a `fileName` is not deduplicated, the [`output.assetFileNames`](../configuration-options/index.md#output-assetfilenames) name pattern will be used. In that case, when several emitted assets are deduplicated this way, `output.assetFileNames` is only called once for them and the `[name]` placeholder is based on the shortest name emitted so far, ties broken alphabetically.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

如果这个资源对应的是硬盘上的一个实际文件，那么 `originalFileName` 应该被设置为这个文件的绝对路径。在这种情况下，这个属性会被传递给后续接收 `PreRenderedAsset` 或 `OutputAsset`（比如 [`generateBundle`](#generatebundle)）的插件钩子。在监视模式下，Rollup 也会自动监视这个文件的变化，如果它发生了变化，就会触发重建。因此，对于这个文件，你不需要调用 `this.addWatchFile`。

如果 `needsCodeReference` 设置为 `true`，并且此资源在输出中没有任何代码通过 `import.meta.ROLLUP_FILE_URL_referenceId` 引用，则 Rollup 将不会产出它。同时这也遵从通过除屑优化删除的引用，即如果相应的 `import.meta.ROLLUP_FILE_URL_referenceId` 是源代码的一部分，但实际上没有使用，引用被除屑优化给删除掉，也不会打包出相关的资源文件。

### this.error

|  |  |
| --: | :-- |
| 类型： | `(error: string \| RollupLog \| Error, position?: number \| { column: number; line: number }) => never` |

结构上等同于 [`this.warn`](#this-warn)，除了它还会中止捆绑过程并显示错误。有关 `RollupLog` 类型的信息，请参阅 [`onLog`](../configuration-options/index.md#onlog) 选项。

如果传递的是 `Error` 实例，则会直接使用它，否则将使用给定的错误消息创建一个新的 `Error` 实例，并且所有附加的提供的属性都会被添加到错误中。

在 [`onLog`](#onlog) 钩子之外的所有钩子中，错误将被增强为 `code: "PLUGIN_ERROR"` 和 `plugin: plugin.name` 属性。如果 `code` 属性已经存在，并且代码不是以 `PLUGIN_` 开头，则它将重命名为 `pluginCode`。

在 [`onLog`](#onlog) 钩子中，这个函数是将警告转换为错误的简单方法，同时保留警告的所有附加属性：

```js twoslash
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function myPlugin() {
	return {
		name: 'my-plugin',
		onLog(level, log) {
			if (level === 'warn' && log.code === 'THIS_IS_NOT_OK') {
				return this.error(log);
			}
		}
	};
}
```

当在 `transform` 钩子中使用时，当前模块的 `id` 也将被添加，并且可以提供一个 `position`。这是一个字符索引或文件位置，它将用于增强日志，包括 `pos`，`loc`（一个标准的 `{ file, line, column }` 对象）和 `frame`（显示位置的代码片段）。

### this.fs

|        |                  |
| -----: | :--------------- |
| 类型： | `RollupFsModule` |

<<<<<<< HEAD
提供对文件系统的抽象访问。有关 `RollupFsModule` 类型的信息，请参阅 [`fs` 选项](../configuration-options/index.md#fs) 的文档。如果插件使用此选项而不是直接导入 `node:fs`，则它们可以在提供内存文件系统的浏览器构建中使用。
=======
Provides abstract access to the file system. For the `RollupFsModule` type, see the documentation of the [`fs` option](../configuration-options/index.md#fs). Plugins are encouraged to use this for all their file operations instead of directly importing `node:fs`: then they can be used in browser builds that provide an in-memory file system via the `fs` option, and their file operations automatically respect the [`maxParallelFileOps`](../configuration-options/index.md#maxparallelfileops) option.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

### this.getCombinedSourcemap

|       |                   |
| ----: | :---------------- |
| 类型: | `() => SourceMap` |

<<<<<<< HEAD
获取所有先前插件的组合源映射。此上下文函数只能在 [`transform`](#transform) 插件钩子中使用。
=======
Get the combined source maps of all previous plugins. This context function can only be used in the [`transform`](#transform) plugin hook. If the bottom-most map of the module provides scopes that describe its original source, the returned map contains them. It does not derive `ranges`: Rollup derives those for the bundle from its final mappings, so a map returned from a `transform` hook needs no ranges either.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

### this.getFileName

|       |                                   |
| ----: | :-------------------------------- |
| 类型: | `(referenceId: string) => string` |

获取通过 [`this.emitFile`](#this-emitfile) 产出的块或资源的文件名。文件名将相对于 `outputOptions.dir`。

### this.getModuleIds

|       |                                  |
| ----: | :------------------------------- |
| 类型: | `() => IterableIterator<string>` |

返回一个 `Iterator`，可访问当前图中的所有模块 ID。它可以通过以下方式进行迭代：

```js
for (const moduleId of this.getModuleIds()) {
	/* ... */
}
```

或者通过 `Array.from(this.getModuleIds())` 转换成数组。

### this.getModuleInfo

<<<<<<< HEAD
|        |                                              |
| -----: | :------------------------------------------- |
| 类型： | `(moduleId: string) => (ModuleInfo \| null)` |
=======
|       |                                                      |
| ----: | :--------------------------------------------------- |
| Type: | `(moduleId: UniqueModuleId) => (ModuleInfo \| null)` |
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

```typescript
type UniqueModuleId =
	string | { rawId: string; attributes?: Record<string, string> };

interface ModuleInfo {
<<<<<<< HEAD
	id: string; // 模块的 ID，方便使用
	code: string | null; // 模块的源代码，如果是外部模块或尚未可用，则为 `null`
	ast: ESTree.Program; // 如果可用，则为解析的抽象语法树
	hasDefaultExport: boolean | null; // 是否有默认导出，如果是外部模块或尚未可用，则为 `null`
	isEntry: boolean; // 是否为用户或插件定义的入口点
	isExternal: boolean; // 对于被引用但未包含在图形中的外部模块
	isIncluded: boolean | null; // 是否除屑优化后包含模块，如果是外部模块或尚未可用，则为 `null`
	importedIds: string[]; // 由此模块静态导入的模块 ID
	importedIdResolutions: ResolvedId[]; // 静态导入 ID 的解析方式，用于 this.load
	importers: string[]; // 静态导入此模块的所有模块的 ID
	exportedBindings: Record<string, string[]> | null; // 包含与 `from` 路径相关的所有导出变量，如果是外部模块，则为 `null`
	exports: string[] | null; // 所有导出变量，如果是外部模块，则为 `null`
	dynamicallyImportedIds: string[]; // 通过动态 import() 导入此模块的模块 ID
	dynamicallyImportedIdResolutions: ResolvedId[]; // 动态 import() 导入的 ID 的解析方式
	dynamicImporters: string[]; // 动态导入此模块的所有模块的 ID
	implicitlyLoadedAfterOneOf: string[]; // 隐式关系，通过 this.emitFile 声明
	implicitlyLoadedBefore: string[]; // 隐式关系，通过 this.emitFile 声明
	attributes: { [key: string]: string }; // 此模块的导入属性
	meta: { [plugin: string]: any }; // 自定义模块元数据
	moduleSideEffects: boolean | 'no-treeshake'; // 如果未从中导入任何内容，则是否包含此模块的导入
	syntheticNamedExports: boolean | string; // 合成命名导出的最终值
}

interface ResolvedId {
	id: string; // 导入模块的 ID
	external: boolean | 'absolute'; // 此模块是否为外部模块，“absolute”表示它不会在模块中呈现为相对路径
	attributes: { [key: string]: string }; // 此导入的导入属性
	meta: { [plugin: string]: any }; // 解析模块时的自定义模块元数据
	moduleSideEffects: boolean | 'no-treeshake'; // 是否观察到模块的副作用，是否启用了除屑优化
	resolvedBy: string; // 哪个插件解析了此模块，如果由 Rollup 自身解析，则为“rollup”
	syntheticNamedExports: boolean | string; // 模块是否允许导入不存在的命名导出
=======
	id: string; // the id of the module, for convenience
	rawId: string; // the id of the module without import attributes
	attributes: { [key: string]: string }; // import attributes for this module
	code: string | null; // the source code of the module, `null` if external or not yet available
	ast: ast.LazyNode<ast.Program> | null; // the parsed abstract syntax tree if available
	hasDefaultExport: boolean | null; // is there a default export, `null` if external or not yet available
	isEntry: boolean; // is this a user- or plugin-defined entry point
	isExternal: boolean; // for external modules that are referenced but not included in the graph
	isIncluded: boolean | null; // is the module included after tree-shaking, `null` if external or not yet available
	importedIds: string[]; // the module ids statically imported by this module
	importedIdResolutions: ResolvedImport[]; // how statically imported ids were resolved, for use with this.load
	importers: string[]; // the ids of all modules that statically import this module
	exportedBindings: Record<string, string[]> | null; // contains all exported variables associated with the path of `from`, `null` if external
	exports: string[] | null; // all exported variables, `null` if external
	dynamicallyImportedIds: string[]; // the module ids imported by this module via dynamic import()
	dynamicallyImportedIdResolutions: ResolvedImport[]; // how ids imported via dynamic import() were resolved
	dynamicImporters: string[]; // the ids of all modules that import this module via dynamic import()
	implicitlyLoadedAfterOneOf: string[]; // implicit relationships, declared via this.emitFile
	implicitlyLoadedBefore: string[]; // implicit relationships, declared via this.emitFile
	meta: { [plugin: string]: any }; // custom module meta-data
	moduleSideEffects: boolean | 'no-treeshake'; // are imports of this module included if nothing is imported from it
	syntheticNamedExports: boolean | string; // final value of synthetic named exports
}

interface ResolvedId {
	id: string; // the resolved id of the imported module without import attributes
	external: boolean | 'absolute'; // is this module external, "absolute" means it will not be rendered as relative in the module
	attributes: { [key: string]: string }; // import attributes for this import
	meta: { [plugin: string]: any }; // custom module meta-data when resolving the module
	moduleSideEffects: boolean | 'no-treeshake'; // are side effects of the module observed, is tree-shaking enabled
	resolvedBy: string; // which plugin resolved this module, "rollup" if resolved by Rollup itself
	syntheticNamedExports: boolean | string; // does the module allow importing non-existing named exports
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8
}

interface ResolvedImport extends ResolvedId {
	id: string; // the module id of the imported module, which also encodes its import attributes
	rawId: string; // the resolved id of the imported module without import attributes
}
```

<<<<<<< HEAD
返回有关所讨论的模块的其他信息。
=======
Returns additional information about the module in question. See [Working with ASTs](#working-with-asts) for important details about the `ast` property.

The `id` of a `ResolvedImport` is the module id of the imported module, which also encodes its import attributes (see [Module identity](#module-identity)) and matches the entries of `importedIds` and `dynamicallyImportedIds`, while its `rawId` is the resolved id without import attributes. In contrast, the `id` of the `ResolvedId` returned by [`this.resolve`](#this-resolve) does not contain import attributes. Like the result of `this.resolve`, a `ResolvedImport` that is not external can be passed directly to [`this.load`](#this-load).
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

在构建期间，此对象表示有关模块的当前可用信息，但在 [`buildEnd`](#buildend) 钩子之前可能不准确：

<<<<<<< HEAD
- `id` 和 `isExternal` 永远不会更改。
- `code`、`ast`、`hasDefaultExport`、`exports` 和 `exportedBindings` 仅在解析后可用，即在 [`moduleParsed`](#moduleparsed) 钩子中或在等待 [`this.load`](#this-load) 后。此时，它们将不再更改。
- 如果 `isEntry` 为 `true`，则它将不再更改。但是，模块可以在解析后通过 [`this.emitFile`](#this-emitfile) 或因为插件在解析入口点时通过 [`this.load`](#this-load) 检查潜在入口点而成为入口点。因此，在 [`transform`](#transform) 钩子中不建议依赖此标志。在 `buildEnd` 之后，它将不再更改。
- 同样，`implicitlyLoadedAfterOneOf` 可以在 `buildEnd` 之前通过 [`this.emitFile`](#this-emitfile) 随时接收其他条目。
- `importers`、`dynamicImporters` 和 `implicitlyLoadedBefore` 将以空数组开始，随着发现新的导入者和隐式依赖项而接收其他条目。在 `buildEnd` 之后，它们将不再更改。
- `isIncluded` 仅在 `buildEnd` 后可用，在此时它将不再更改。
- 当模块已解析并解析其依赖项时，`importedIds`、`importedIdResolutions`、`dynamicallyImportedIds` 和 `dynamicallyImportedIdResolutions` 可用。这是在 `moduleParsed` 钩子中或在等待 [`this.load`](#this-load) 时使用 `resolveDependencies` 标志的情况。此时，它们将不再更改。
- `attributes`、`meta`、`moduleSideEffects` 和 `syntheticNamedExports` 可以通过 [`load`](#load) 和 [`transform`](#transform) 钩子更改。此外，尽管大多数属性是只读的，但这些属性是可写的，并且如果在触发 `buildEnd` 钩子之前发生更改，这些更改将被捕获。不应该覆盖 `meta` 本身，但随时可以修改其属性以存储有关模块的元信息。这样做的优势是，与在插件中保持状态相比，在缓存中使用时会将 `meta` 持久化并恢复，例如当从 CLI 使用监视模式时。
=======
- `id`, `rawId`, `attributes` and `isExternal` will never change.
- `code`, `ast`, `hasDefaultExport`, `exports` and `exportedBindings` are only available after parsing, i.e. in the [`moduleParsed`](#moduleparsed) hook or after awaiting [`this.load`](#this-load). At that point, they will no longer change.
- if `isEntry` is `true`, it will no longer change. It is however possible for modules to become entry points after they are parsed, either via [`this.emitFile`](#this-emitfile) or because a plugin inspects a potential entry point via [`this.load`](#this-load) in the [`resolveId`](#resolveid) hook when resolving an entry point. Therefore, it is not recommended relying on this flag in the [`transform`](#transform) hook. It will no longer change after `buildEnd`.
- Similarly, `implicitlyLoadedAfterOneOf` can receive additional entries at any time before `buildEnd` via [`this.emitFile`](#this-emitfile).
- `importers`, `dynamicImporters` and `implicitlyLoadedBefore` will start as empty arrays, which receive additional entries as new importers and implicit dependents are discovered. They will no longer change after `buildEnd`.
- `isIncluded` is only available after `buildEnd`, at which point it will no longer change.
- `importedIds`, `importedIdResolutions`, `dynamicallyImportedIds` and `dynamicallyImportedIdResolutions` are available when a module has been parsed and its dependencies have been resolved. This is the case in the `moduleParsed` hook or after awaiting [`this.load`](#this-load) with the `resolveDependencies` flag. At that point, they will no longer change.
- `meta`, `moduleSideEffects` and `syntheticNamedExports` can be changed by [`load`](#load) and [`transform`](#transform) hooks. Moreover, while most properties are read-only, these properties are writable and changes will be picked up if they occur before the `buildEnd` hook is triggered. `meta` itself should not be overwritten, but it is ok to mutate its properties at any time to store meta information about a module. The advantage of doing this instead of keeping state in a plugin is that `meta` is persisted to and restored from the cache if it is used, e.g. when using watch mode from the CLI.

In `exports` and `exportedBindings`, `"*"` stands for an `export * from` declaration. To tell them apart, export names starting with `*` are listed with an additional `*`, e.g. `export { foo as "*" }` is listed as `"**"`.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

如果找不到模块 ID，则返回 `null`。

### this.getWatchFiles {#this-getwatchfiles}

|       |                  |
| ----: | :--------------- |
| Type: | `() => string[]` |

获取以前已监视的文件的 ID。包括通过 `this.addWatchFile` 添加的插件和在构建期间由 Rollup 隐式添加的文件。

### this.info {#this-info}

|  |  |
| --: | :-- |
| 类型： | `(log: string \| RollupLog \| (() => RollupLog \| string), position?: number \| { column: number; line: number }) => void` |

生成一个 `"info"` 日志。有关详细信息，请参阅 [`this.warn`](#this-warn)。信息日志始终会被 Rollup 添加 `code: "PLUGIN_LOG"`。由于这些日志默认会被显示，因此请使用它们来显示所有用户在每次构建时都会看到的信息，而不是警告。

如果 [`logLevel`](../configuration-options/index.md#loglevel) 选项设置为 `"warn"` 或 `"silent"`，则此方法不会执行任何操作。

### this.load

|       |        |
| ----: | :----- |
| Type: | `Load` |

```typescript
type Load = (options: {
	id: UniqueModuleId;
	attributes?: Record<string, string> | null;
	resolveDependencies?: boolean;
	meta?: CustomPluginOptions | null;
	moduleSideEffects?: boolean | 'no-treeshake' | null;
	syntheticNamedExports?: boolean | string | null;
}) => Promise<ModuleInfo>;
```

<<<<<<< HEAD
加载并解析与给定 ID 对应的模块，并在提供的情况下附加附加的元信息到模块。这将触发与其他模块导入该模块时相同的 [`load`](#load)、[`transform`](#transform) 和 [`moduleParsed`](#moduleparsed) 钩子。

这使你可以在决定如何在 [`resolveId`](#resolveid) 钩子中解析它们之前检查模块的最终内容，并解析为代理模块。如果模块稍后成为图的一部分，则使用此上下文函数没有额外的开销，因为模块不会再次解析。该签名允许你直接将 [`this.resolve`](#this-resolve) 的返回值传递给此函数，只要它既不是 `null` 也不是外部的。
=======
The `UniqueModuleId` type is defined in [`this.getModuleInfo`](#this-getmoduleinfo).

Loads and parses the module corresponding to the given id, attaching additional meta information to the module if provided. The id can either be a string or a `{ rawId, attributes }` object if you need to identify a module that uses import attributes. This will trigger the same [`load`](#load), [`transform`](#transform) and [`moduleParsed`](#moduleparsed) hooks that would be triggered if the module were imported by another module.

Alternatively, you can provide the import attributes via the `attributes` option, which are then combined with the id. If the id already specifies attributes, i.e. it is a composite id like `moduleInfo.id` (see [Module identity](#module-identity)) or an object with an `attributes` property, the `attributes` option needs to specify the same attributes, otherwise Rollup throws a `CONFLICTING_MODULE_ATTRIBUTES` error. Here, an empty object explicitly means "no import attributes" on both sides, while `null` or omitting the option uses the attributes of the id.

This allows you to inspect the final content of modules before deciding how to resolve them in the [`resolveId`](#resolveid) hook and e.g. resolve to a proxy module instead. If the module becomes part of the graph later, there is no additional overhead from using this context function as the module will not be parsed again. The signature allows you to directly pass the return value of [`this.resolve`](#this-resolve), including its `attributes`, to this function as long as it is neither `null` nor external.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

返回的 Promise 将在模块完全转换和解析之后但在解析任何导入之前解析。这意味着生成的 `ModuleInfo` 将具有空的 `importedIds`、`dynamicallyImportedIds`、`importedIdResolutions` 和 `dynamicallyImportedIdResolutions`。这有助于避免在 `resolveId` 钩子中等待 `this.load` 时出现死锁情况。如果你对 `importedIds` 和 `dynamicallyImportedIds` 感兴趣，可以实现 `moduleParsed` 钩子或传递 `resolveDependencies` 标志，这将使 `this.load` 返回的 Promise 等待所有依赖项 ID 解析。

<<<<<<< HEAD
请注意，关于 `assertions`、`meta`、`moduleSideEffects` 和 `syntheticNamedExports` 选项，与 `resolveId` 钩子相同的限制适用：仅当模块尚未加载时，它们的值才会生效。因此，非常重要的是首先使用 `this.resolve` 查找任何插件是否想要在其 `resolveId` 钩子中设置这些选项的特殊值，并在适当时将这些选项传递给 `this.load`。下面的示例展示了如何处理包含特殊代码注释的模块以添加代理模块。请注意重新导出默认导出的特殊处理：
=======
Note that with regard to the `meta`, `moduleSideEffects` and `syntheticNamedExports` options, the same restrictions apply as for the `resolveId` hook: Their values only have an effect if the module has not been loaded yet. Thus, it is very important to use `this.resolve` first to find out if any plugins want to set special values for these options in their `resolveId` hook, and pass these options on to `this.load` if appropriate. The example below showcases how this can be handled to add a proxy module for modules containing a special code comment. Note the special handling for re-exporting the default export:
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

```js twoslash
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
export default function addProxyPlugin() {
	return {
		async resolveId(source, importer, options) {
<<<<<<< HEAD
			if (importer?.endsWith('?proxy')) {
				// 不代理使用代理的 ID
=======
			if (options.importerRawId?.endsWith('?proxy')) {
				// Do not proxy ids used in proxies
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8
				return null;
			}
			// 我们确保将任何 resolveId 选项传递给
			// this.resolve 以获取模块 id
			const resolution = await this.resolve(source, importer, options);
			// 我们只能预加载现有的和非外部的 id
			if (resolution && !resolution.external) {
				// 将整个解析信息传递下去
				const moduleInfo = await this.load(resolution);
				if (moduleInfo.code.includes('/* use proxy */')) {
					// The proxy gets the attributes of the proxied module
					// so that it can forward them
					return {
						attributes: resolution.attributes,
						id: `${resolution.id}?proxy`
					};
				}
			}
			// 由于我们已经完全解析了模块
			// 因此没有理由再次解析它
			return resolution;
		},
<<<<<<< HEAD
		load(id) {
			if (id.endsWith('?proxy')) {
				const importee = id.slice(0, -'?proxy'.length);
				// 请注意
				// 命名空间重新导出不会重新导出默认导出
				let code = `console.log('proxy for ${importee}'); export * from ${JSON.stringify(
					importee
				)};`;
				// 我们知道在解析代理时
				// importee 已经完全加载和解析
				// 因此我们可以依赖 hasDefaultExport
				if (this.getModuleInfo(importee).hasDefaultExport) {
					code += `export { default } from ${JSON.stringify(importee)};`;
=======
		load(id, { attributes, rawId }) {
			// The id of a proxy for a module with import attributes also
			// encodes those attributes, so we match on the raw id
			if (rawId.endsWith('?proxy')) {
				const importee = rawId.slice(0, -'?proxy'.length);
				// The proxy has the same import attributes as the proxied
				// module, which we need to forward to identify the module
				const importeeWithAttributes = `${JSON.stringify(
					importee
				)} with ${JSON.stringify(attributes)}`;
				// Note that namespace reexports do not reexport default
				// exports
				let code = `console.log('proxy for ${importee}'); export * from ${importeeWithAttributes};`;
				// We know that while resolving the proxy, importee was
				// already fully loaded and parsed, so we can rely on
				// hasDefaultExport
				if (
					this.getModuleInfo({ attributes, rawId: importee })
						.hasDefaultExport
				) {
					code += `export { default } from ${importeeWithAttributes};`;
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8
				}
				return code;
			}
			return null;
		}
	};
}
```

如果模块已经被加载，`this.load` 将等待解析完成并返回其模块信息。如果模块尚未被其他模块导入，则不会自动触发加载此模块导入的其他模块。相反，只有在此模块至少被导入一次后，静态和动态依赖项才会被加载一次。

虽然在 `resolveId` 钩子中使用 `this.load` 是安全的，但在 `load` 或 `transform` 钩子中等待它时应非常小心。如果模块图中存在循环依赖关系，这很容易导致死锁，因此任何插件都需要手动注意避免在处于循环中的任何模块的 `load` 或 `transform` 中等待 `this.load`。

这里是另一个更详细的示例，其中我们通过 `resolveDependencies` 选项和对 `this.load` 的重复调用来扫描整个依赖子图。我们使用已处理模块 ID 的 `Set` 来处理循环依赖关系。插件的目标是向每个动态导入的块添加日志，该日志仅列出块中的所有模块。虽然这只是一个玩具示例，但该技术可以用于例如为子图中导入的所有 CSS 创建单个样式标记。

```js twoslash
// 前导的 \0 指示其他插件不要尝试解析、加载
// 或转换我们的代理模块
const DYNAMIC_IMPORT_PROXY_PREFIX = '\0dynamic-import:';

// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
export default function dynamicChunkLogsPlugin() {
	return {
		name: 'dynamic-chunk-logs',
<<<<<<< HEAD
		async resolveDynamicImport(specifier, importer) {
			// 忽略非静态目标
			if (!(typeof specifier === 'string')) return;
			// 获取导入目标的 id 和初始元信息
			const resolved = await this.resolve(specifier, importer);
			// 忽略外部目标。
			// 显式外部具有 "external" 属性，而未解析的导入为 "null"。
=======
		async resolveDynamicImport(specifier, importer, { attributes }) {
			// Ignore non-static targets
			if (!(typeof specifier === 'string')) return;
			// Get the id and initial meta information of the import target
			const resolved = await this.resolve(specifier, importer, {
				attributes
			});
			// Ignore external targets. Explicit externals have the
			// "external" property while unresolved imports are "null".
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8
			if (resolved && !resolved.external) {
				// 我们在这里触发加载模块，
				// 而不等待它，
				// 因为 resolveId 钩子中附加的元信息，
				// 可能包含在 "resolved" 中，
				// 像 "commonjs" 这样的插件可能依赖于它，
				// 只有在第一次加载模块时才会附加到模块上。
				// 这确保了在稍后使用 "this.load" 再次在 load 钩子中使用仅模块 id 时，
				// 不会丢失此元信息。
				this.load(resolved);
				// The proxy gets the attributes of the proxied module so
				// that it can forward them
				return {
					attributes: resolved.attributes,
					id: `${DYNAMIC_IMPORT_PROXY_PREFIX}${resolved.id}`
				};
			}
		},
<<<<<<< HEAD
		async load(id) {
			// 忽略所有文件，除了我们的动态导入代理
			if (!id.startsWith('\0dynamic-import:')) return null;
			const actualId = id.slice(DYNAMIC_IMPORT_PROXY_PREFIX.length);
			// 为了允许并行加载模块，同时保持复杂度低，
			// 我们不直接等待每个 "this.load" 调用，
			// 而是将它们的 Promise 放入一个数组中，
			// 在 async for 循环中通过 await 它们。
=======
		async load(id, { attributes, rawId }) {
			// Ignore all files except our dynamic import proxies. As the
			// proxy has the same import attributes as the proxied module,
			// we match on the raw id and forward the attributes.
			if (!rawId.startsWith(DYNAMIC_IMPORT_PROXY_PREFIX)) return null;
			const actualId = rawId.slice(DYNAMIC_IMPORT_PROXY_PREFIX.length);
			const actualIdWithAttributes = `${JSON.stringify(
				actualId
			)} with ${JSON.stringify(attributes)}`;
			// To allow loading modules in parallel while keeping
			// complexity low, we do not directly await each "this.load"
			// call but put their promises into an array where we await
			// them via an async for loop.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8
			const moduleInfoPromises = [
				this.load({ attributes, id: actualId, resolveDependencies: true })
			];
<<<<<<< HEAD
			// 我们在这里跟踪每个已加载的依赖项，
			// 以便我们不会加载文件两次，
			// 并且在存在循环依赖项时也不会卡住。
			const dependencies = new Set([actualId]);
			// "importedIdResolutions" 跟踪 resolveId 钩子创建的对象。
			// 我们使用这些对象而不是 "importedIds"，
			// 以便再次不会丢失重要的元信息。
			for await (const { importedIdResolutions } of moduleInfoPromises) {
				for (const resolved of importedIdResolutions) {
					if (!dependencies.has(resolved.id)) {
						dependencies.add(resolved.id);
						moduleInfoPromises.push(
							this.load({ ...resolved, resolveDependencies: true })
						);
					}
=======
			// We track the ids of all loaded modules here so that we do
			// not get stuck when there are circular dependencies. Module
			// ids also encode import attributes so that importing the
			// same file with different attributes is tracked separately.
			const dependencies = new Set();
			// "importedIdResolutions" tracks the objects created by
			// resolveId hooks. We are using those instead of "importedIds"
			// so that again, important meta information is not lost.
			for await (const moduleInfo of moduleInfoPromises) {
				if (dependencies.has(moduleInfo.id)) continue;
				dependencies.add(moduleInfo.id);
				for (const resolved of moduleInfo.importedIdResolutions) {
					moduleInfoPromises.push(
						this.load({ ...resolved, resolveDependencies: true })
					);
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8
				}
			}
			// 当动态块加载时，我们记录其中的所有模块。
			let code = `console.log([${[...dependencies]
				.map(JSON.stringify)
<<<<<<< HEAD
				.join(', ')}]); export * from ${JSON.stringify(actualId)};`;
			// 命名空间重新导出不会重新导出默认导出，
			// 因此如果存在默认导出，我们需要手动重新导出它
			if (this.getModuleInfo(actualId).hasDefaultExport) {
				code += `export { default } from ${JSON.stringify(actualId)};`;
=======
				.join(', ')}]); export * from ${actualIdWithAttributes};`;
			// Namespace reexports do not reexport default exports, which
			// is why we reexport it manually if it exists
			if (
				this.getModuleInfo({ attributes, rawId: actualId }).hasDefaultExport
			) {
				code += `export { default } from ${actualIdWithAttributes};`;
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8
			}
			return code;
		}
	};
}
```

### this.meta

|        |                                               |
| -----: | :-------------------------------------------- |
| 类型： | `{rollupVersion: string, watchMode: boolean}` |

一个包含潜在有用的 Rollup 元数据的对象：

- `rollupVersion`：在 `package.json` 中定义的 Rollup 当前运行的版本。
- `watchMode`：如果通过 `rollup.watch(...)` 或从命令行使用 `--watch` 启动 Rollup，则为 `true`，否则为 `false`。

`meta` 是从 [`options`](#options) 钩子中访问的唯一上下文属性。

### this.parse

<<<<<<< HEAD
|        |                                                            |
| -----: | :--------------------------------------------------------- |
| 类型： | `(code: string, options?: ParseOptions) => ESTree.Program` |
=======
|  |  |
| --: | :-- |
| Type: | `(code: string, options?: PluginParseOptions) => ParseResult<ast.Program> \| Promise<ParseResult<ast.Program>>` |
|  | `(code: string, options: PluginParseOptions & { async: true; codeEditor: true \| CodeEditorOptions }) => Promise<{ ast: ast.Program; codeEditor: CodeEditor }>` |
|  | `(code: string, options: PluginParseOptions & { async: true; codeEditor?: false }) => Promise<ast.Program>` |
|  | `(code: string, options: PluginParseOptions & { async?: false; codeEditor: true \| CodeEditorOptions }) => { ast: ast.Program; codeEditor: CodeEditor }` |
|  | `(code: string, options?: PluginParseOptions & { async?: false; codeEditor?: false }) => ast.Program` |
|  | `(code: string, options: PluginParseOptions & { async: true }) => Promise<ParseResult<ast.Program>>` |
|  | `(code: string, options: PluginParseOptions & { codeEditor?: false }) => ast.Program \| Promise<ast.Program>` |
|  | `(code: string, options?: PluginParseOptions & { async?: false }) => ParseResult<ast.Program>` |
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

```typescript
interface CodeEditorOptions {
	scopes?: boolean | 'auto';
}

interface ParseOptions {
	allowReturnOutsideFunction?: boolean;
	async?: never;
	codeEditor?: boolean | CodeEditorOptions;
	jsx?: boolean;
}

interface PluginParseOptions extends Omit<ParseOptions, 'async'> {
	async?: boolean;
}

type ParseResult<Ast> = Ast | { ast: Ast; codeEditor: CodeEditor };
```

Use Rollup's internal SWC-based parser to parse code to an [ESTree-compatible](https://github.com/estree/estree) AST. The returned AST is a fully materialized plain JavaScript object.

The result follows the option literals: `this.parse(code)` and `this.parse(code, { async: false })` return the AST, `{ async: true }` returns a promise for it, and `codeEditor: true` replaces the AST with `{ ast, codeEditor }` in both the synchronous and the promised case.

When an option is not a literal, the result falls back to a union whose width depends on the option. A runtime `boolean` for `codeEditor` widens the result to `ParseResult<ast.Program>`, which a literal `async: true` turns into `Promise<ParseResult<ast.Program>>`. A runtime `boolean` for `async` without a `codeEditor` that may be `true` gives `ast.Program | Promise<ast.Program>`; with one, it widens to `ParseResult<ast.Program> | Promise<ParseResult<ast.Program>>`, so `await` first and then check for the `codeEditor` property.

Options typed as `ParseOptions` are always synchronous, as that type does not allow `async`, and give a `ParseResult<ast.Program>` in which `'codeEditor' in result` tells the shape. Options typed as `PluginParseOptions` widen the result the most. To keep the exact result type while sharing options in a variable, declare them with `satisfies` instead of a type annotation, using `satisfies PluginParseOptions` when they may contain `async`.

- `allowReturnOutsideFunction`: When `true` this allows return statements to be outside functions to e.g. support parsing CommonJS code.
- `async`: When `true`, parsing returns a promise: native builds parse on a different thread, WebAssembly builds on the same one. When omitted or `false`, the result is returned directly. This will become the default in a future major version; passing `async: false` will then keep parsing synchronously in hooks that cannot be async.
- `codeEditor`: When `true` or a `CodeEditorOptions` object, an object `{ ast, codeEditor }` is returned instead of the AST so that the parsed code can be edited and mapped back to the original source. It changes the result, so a runtime `boolean` widens the result to `ParseResult` and has to be narrowed. Pass a `CodeEditorOptions` object to control whether the maps generated by the editor include scopes. See below.
- `jsx`: When `true`, JSX syntax is supported in the parsed code.

To return a sourcemap for a transformation that only touches parts of the code, Rollup can collect the position of every AST node while parsing and pass it to an editor. The following plugin adds a generated doc comment in front of every named and default export:

```js twoslash
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
export function injectGeneratedComments() {
	return {
		name: 'inject-generated-comments',
		async transform(code) {
			const { ast, codeEditor } = await this.parse(code, {
				async: true,
				codeEditor: true
			});
			for (const statement of ast.body) {
				if (
					statement.type === 'ExportNamedDeclaration' ||
					statement.type === 'ExportDefaultDeclaration'
				) {
					codeEditor.appendLeft(statement.start, '/** @generated */\n');
				}
			}
			if (!codeEditor.hasChanged()) return null;
			return {
				code: codeEditor.toString(),
				map: codeEditor.generateMap()
			};
		}
	};
}
```

<<<<<<< HEAD
使用 Rollup 的内部基于 SWC 的解析器将代码解析为 [ESTree-compatible](https://github.com/estree/estree) AST。
=======
Rollup links each transform map to the module id itself, so the default options are enough; `source` and `includeContent` only matter if the map is handed to another tool, and a content copy is then kept in memory and in the cache.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

The editor is a [`magic-string`](https://github.com/Rich-Harris/magic-string) instance that Rollup prepared with the positions of all AST nodes: it stores edits by their position in the original code and generates a sourcemap that maps the edited code back to it. As the position of every node is known, the map also contains mappings for all unedited parts, so code that is not touched by your plugin still points to the correct location. The editing methods `overwrite`, `update`, `remove`, `move`, `appendLeft`, `appendRight`, `prependLeft`, `prependRight`, `append` and `prepend` refer to positions in the original code, while `trim`, `trimStart`, `trimEnd`, `trimLines` and `indent` work on the whole code; all of them return the editor for chaining. `codeEditor.original` is the original code, `codeEditor.toString()` returns the edited code and `codeEditor.hasChanged()` tells you whether anything was changed. See the [magic-string documentation](https://github.com/Rich-Harris/magic-string) for details on these methods; Rollup only types the subset of magic-string's API that it supports. The `hires` modes of magic-string are not offered because they ignore the prepared node positions, and they are also much slower. To edit code that Rollup did not parse, use [`this.createCodeEditor`](#this-createcodeeditor), whose editors map word boundaries instead of AST node positions.

`generateMap` adds the `scopes` field of the [TC39 sourcemap scopes proposal](https://tc39.es/ecma426/branch/proposal-scopes/) when the editor was created with `{ scopes: 'auto' }` or without a `scopes` option and the map can become the bottom-most map of its module: in the `load` hook, and in the `transform` hook as long as no sourcemap exists for the module yet. That is the default; only that map can supply the original scopes of a source in the bundle, while the map of a later transform hook or of any other hook cannot, so those maps leave the field out. The scope tree describes the original code and does not change with your edits. `generateMap` does not add `ranges`: Rollup ignores them in plugin maps and derives them for the bundle from its final mappings, see [`output.sourcemapScopes`](../configuration-options/index.md#output-sourcemapscopes). Such a map can be returned from your plugin as the transform map of the module, but the scopes only reach the bundle when sourcemaps are generated and [`output.sourcemapScopes`](../configuration-options/index.md#output-sourcemapscopes) is enabled. Pass `codeEditor: { scopes: true }` or `codeEditor: { scopes: false }` to override that for all maps the editor generates. `{ scopes: false }` is worth passing when the build does not generate sourcemaps or when the map is not returned as the map of the module, as the scopes are then never used. Generating the scopes adds work when the editor is created by `this.parse` or `this.parseAndWalk` and when `generateMap` is called. The variables of a scope are listed without bindings, as the expressions that evaluate to them cannot be known after arbitrary edits: a debugger can show the variables of a scope but not their values.

### this.parseAndWalk

|  |  |
| --: | :-- |
| Type: | `(code: string, visitors: ParseAndWalkVisitors<ParseAndWalkApi & { codeEditor: CodeEditor }>, options: ParseAndWalkOptions & { codeEditor: true \| CodeEditorOptions }) => Promise<{ codeEditor: CodeEditor }>` |
|  | `(code: string, visitors: ParseAndWalkVisitors, options?: ParseAndWalkOptions & { codeEditor?: false }) => Promise<void>` |
|  | `(code: string, visitors: ParseAndWalkVisitors, options?: ParseAndWalkOptions) => Promise<void \| { codeEditor: CodeEditor }>` |

```typescript
interface ParseAndWalkOptions extends ParseOptions {
	collectScopes?: boolean;
}

interface ParseAndWalkApi {
	codeEditor?: CodeEditor;
	parseChildren: () => void;
	skipChildren: () => void;
	scope?: ParseAndWalkScope;
}

// NodeType is any ESTree-compatible node type name known to Rollup,
// e.g. "Identifier", "CallExpression", etc.
// `node` will be typed accordingly based on the visitor key
type ParseAndWalkVisitors<Api extends ParseAndWalkApi = ParseAndWalkApi> = {
	[NodeType in keyof ast.AstNodeTypeMap]?: (
		node: ast.LazyNode<ast.AstNodeTypeMap[NodeType]>,
		api: Api
	) => void;
};

interface ParseAndWalkScope {
	contains(name: string): boolean;
	end: number;
	kind: 'block' | 'catch' | 'class' | 'function' | 'module';
	name: string | null;
	parent: ParseAndWalkScope | null;
	start: number;
	variables: readonly string[];
}
```

Efficiently walk specific types of AST nodes without traversing the entire tree. This method parses the code and only visits the node types specified in the `visitors` object, providing significant performance benefits when you don't need the full AST.

Each visitor function receives:

- `node`: The lazy AST node with full type information based on the visitor key
- `api.codeEditor`: The editor for the walked code (only present when a `codeEditor` option is passed)
- `api.parseChildren()`: Parse and visit all children of the current node
- `api.skipChildren()`: Skip parsing children of the current node
- `api.scope`: The scope the node lives in (only present when `collectScopes: true` is passed)

```js
this.parseAndWalk(code, {
	Identifier(node, { parseChildren, skipChildren }) {
		// node is typed as Identifier
		console.log('Found identifier:', node.name);
	},
	CallExpression(node, { parseChildren, skipChildren }) {
		// node is typed as CallExpression
		if (
			node.callee.type === 'Identifier' &&
			node.callee.name === 'require'
		) {
			// Process require() calls
			parseChildren(); // Visit arguments
			// Now perform any logic that relies on the arguments being visited
			// ...
		} else {
			skipChildren(); // Do not visit arguments for other calls
		}
	}
});
```

When you pass `{ codeEditor: true }` or a `CodeEditorOptions` object, the visitor api provides a `codeEditor`, and the promise resolves to an object `{ codeEditor }` that contains the same editor, also when no node was visited. This allows rewriting the code while walking it. The following plugin replaces every `console.log(...)` call with `undefined`:

```js twoslash
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
export function replaceConsoleLogs() {
	return {
		name: 'replace-console-logs',
		async transform(code) {
			const { codeEditor } = await this.parseAndWalk(
				code,
				{
					CallExpression(node, api) {
						if (
							node.callee.type === 'MemberExpression' &&
							node.callee.object.type === 'Identifier' &&
							node.callee.object.name === 'console' &&
							node.callee.property.type === 'Identifier' &&
							node.callee.property.name === 'log'
						) {
							api.codeEditor.overwrite(node.start, node.end, 'undefined');
							api.skipChildren();
						}
					}
				},
				{ codeEditor: true }
			);
			if (!codeEditor.hasChanged()) return null;
			return {
				code: codeEditor.toString(),
				map: codeEditor.generateMap()
			};
		}
	};
}
```

If `codeEditor` is a runtime `boolean`, the promise resolves to `void | { codeEditor }`, so check the result before using the editor.

The editor is the same as the one returned by [`this.parse`](#this-parse) with `codeEditor: true`, so the generated map also covers the parts of the code that were not edited.

**Performance characteristics:**

- Only parses nodes matching the specified types (filtering happens in Rust)
- Significantly faster than `this.parse()` followed by manual traversal for selective operations
- Nodes are visited in source order (depth-first traversal)

**Type safety:** When using TypeScript, each visitor function is automatically typed based on its key, so `node` has the correct type for that AST node type (e.g., `Identifier`, `CallExpression`, etc.).

**Error handling:** If you specify an invalid node type name, the method throws an error:

```
Unknown node type "InvalidType" when calling "parseAndWalk".
```

Valid node types are any [ESTree-compatible](https://github.com/estree/estree) AST node types known to Rollup. A full list of supported type names can be found at [src/ast/nodeTypeStrings.ts](https://github.com/rollup/rollup/blob/master/src/ast/nodeTypeStrings.ts). See also [Working with ASTs](#working-with-asts) for details about the AST structure.

#### Scope collection

By default, `parseAndWalk` does not track variable scopes. When you pass `{ collectScopes: true }`, each visitor receives an additional `api.scope` object describing the scope the visited node lives in. `api.scope` always refers to the **surrounding** scope (the scope the node was placed in), not the scope the node itself may create — `Program` is the only exception, since it has no parent and receives its own module scope.

```js
this.parseAndWalk(
	code,
	{
		Identifier(node, { scope, parseChildren }) {
			// `scope.contains` returns true for names declared in the current
			// scope or any parent scope, and false for globals.
			if (!scope.contains(node.name)) {
				console.log(`${node.name} is a global`);
			}
			parseChildren();
		}
	},
	{ collectScopes: true }
);
```

Scope collection is opt-in because it adds a small overhead; when not requested, `api.scope` is simply absent. This is intended as a modern, more efficient replacement for the `attachScopes` helper from `@rollup/pluginutils`.

Besides `contains`, the scope exposes its `kind` (`"module"`, `"function"`, `"class"`, `"block"` or `"catch"`), its `name` for functions and classes (`null` for scopes without a name and for anonymous functions), the names declared directly in it via `variables` in declaration order, and the surrounding scope as `parent`, which is `null` for the module scope. The `start` and `end` offsets are zero-based positions in the parsed code, like the positions of AST nodes, so they can be passed to [`this.error`](#this-error) in the `transform` hook or to the editing methods of a [`CodeEditor`](#this-parse). Note that the scopes reflect the parsed code: a function declaration's name is declared in the scope surrounding the function, while the name of a named function or class expression is declared in its own scope.

As every visitor receives the scope the node lives in, the visitor of a node that creates a scope still gets the surrounding scope — a `FunctionDeclaration` visitor therefore sees the scope that contains the function, not the function's own scope. The scopes created by such a node are reachable through the `parent` of the scopes of the parameters and the body. The following plugin finds the scope that declares a referenced name by walking outwards:

```js
this.parseAndWalk(
	code,
	{
		Identifier(node, { scope }) {
			let current = scope;
			while (current && !current.variables.includes(node.name)) {
				current = current.parent;
			}
			console.log(`${node.name}: ${current?.name ?? 'global'}`);
		}
	},
	{ collectScopes: true }
);
```

Scope collection implements JavaScript's standard lexical scoping rules, including `var` hoisting: a `var` declaration is recorded in the nearest enclosing function, class static block or module scope, not the block it appears in. A class static block is a var scope but still reports the kind `"block"`. Because scope information is collected during AST construction in Rust, `scope.contains` returns the correct answer even for `var` declarations that appear later in the source than the reference being checked.

To use this functionality outside a plugin context, import the standalone [`parseAndWalk`](../javascript-api/index.md#walking-the-ast-efficiently) helper from `rollup/parseAst`.

### this.resolve

|        |           |
| -----: | :-------- |
| 类型： | `Resolve` |

```typescript
type Resolve = (
	source: string,
	importer?: UniqueModuleId,
	options?: {
		skipSelf?: boolean;
		isEntry?: boolean;
		attributes?: Record<string, string>;
		/** @deprecated Provide a UniqueModuleId for importer instead. */
		importerAttributes?: Record<string, string>;
		custom?: { [plugin: string]: any };
	}
) => Promise<ResolvedId | null>;
```

::: tip

<<<<<<< HEAD
此钩子的返回类型 **ResolvedId** 在 [`this.getModuleInfo`](#this-getmoduleinfo) 中定义。
=======
The **UniqueModuleId** and return type **ResolvedId** of this hook are defined in [`this.getModuleInfo`](#this-getmoduleinfo).
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

:::

使用 Rollup 使用的相同插件解析导入到模块 id（即文件名），并确定导入是否应为外部。如果 Rollup 或任何插件无法解析导入，但用户未明确将其标记为外部，则返回 `Promise<null>`。如果返回绝对外部 id，则应通过 [`makeAbsoluteExternalsRelative`](../configuration-options/index.md#makeabsoluteexternalsrelative) 选项或在 [`resolveId`](#resolveid) 钩子中进行显式插件选择，将其保持为绝对输出，`external` 将是 `"absolute"` 而不是 `true`。

`skipSelf` 的默认值是 `true`，因此在解析时将跳过调用 `this.resolve` 的插件的 `resolveId` 钩子。当其他插件在处理原始 `this.resolve` 调用时，也使用 _完全相同的 `source` 和 `importer`_ 在其 `resolveId` 钩子中调用 `this.resolve` 时，原始插件的 `resolveId` 钩子也将跳过这些调用。这里的原理是，插件已经声明它在此时点上“不知道”如何解析这个特定的 `source` 和 `importer` 组合。如果你不想要这种行为，将 `skipSelf` 设置为 `false`，并在必要时实现自己的无限循环预防机制。

你还可以通过 `custom` 选项传递插件特定选项的对象，有关详细信息，请参见 [自定义解析器选项](#custom-resolver-options)。

你在这里传递的 `isEntry` 值将传递给处理此调用的 [`resolveId`](#resolveid) 钩子，否则如果有导入模块，则传递 `false`，如果没有，则传递 `true`。

<<<<<<< HEAD
如果传递 `importerAttributes` 对象，它将假设导入模块的导入属性是该对象中的属性。

如果为 `attributes` 传递对象，则它将模拟使用断言解析导入，例如 `attributes: {type: "json"}` 模拟解析 `import "foo" assert {type: "json"}`。这将传递给处理此调用的任何 [`resolveId`](#resolveid) 钩子，并最终成为返回的对象的一部分。
=======
If `importer` is an object with `rawId` and `attributes`, Rollup will use those values to identify the importing module and pass them to [`resolveId`](#resolveid) as `importerRawId` and `importerAttributes`.

For backwards compatibility, you can provide a string `importer` together with the deprecated `importerAttributes` option. In this case, Rollup will interpret the string as the raw id of the importing module unless it already contains encoded import attributes, in which case the option is ignored. The option is also ignored when `importer` is an object.

If you pass an object for `attributes`, it will simulate resolving an import with import attributes, e.g. `attributes: {type: "json"}` simulates resolving `import "foo" with { type: "json" }`. This will be passed to any [`resolveId`](#resolveid) hooks handling this call and may ultimately become part of the returned object.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

在从 `resolveId` 钩子调用此函数时，你应始终检查是否有意义将 `isEntry`、`custom` 和 `assertions` 选项传递下去。

`resolvedBy` 的值指示哪个插件解析了此源。如果它是由 Rollup 本身解析的，则该值将为 "rollup"。如果插件中的 `resolveId` 钩子解析此源，则该值将是插件的名称，除非它为 `resolvedBy` 返回了显式值。此标志仅用于调试和文档目的，Rollup 不会进一步处理它。

### this.setAssetSource

|       |                                                               |
| ----: | :------------------------------------------------------------ |
| 类型: | `(referenceId: string, source: string \| Uint8Array) => void` |

设置静态资源的延迟源。请注意，你也可以将 Node `Buffer` 作为 `source` 传递，因为它是 `Uint8Array` 的子类。

### this.warn

|  |  |
| --: | :-- |
| 类型: | `(log: string \| RollupLog \| (() => RollupLog \| string), position?: number \| { column: number; line: number }) => void` |

使用此方法将为构建生成警告，这些警告是具有日志级别 `"warn"` 的日志。有关 `RollupLog` 类型的信息，请参阅 [`onLog`](../configuration-options/index.md#onlog) 选项。要生成其他日志，请参阅 [`this.info`](#this-info) 和 [`this.debug`](#this-debug)。要生成错误，请参阅 [`this.error`](#this-error)。

与内部生成的警告一样，这些日志将首先传递给并过滤插件 [`onLog`](#onlog) 钩子，然后再转发到自定义 [`onLog`](../configuration-options/index.md#onlog) 或 [`onwarn`](../configuration-options/index.md#onwarn) 处理程序或打印到控制台。

`warning` 参数可以是一个 `string` 或一个对象，其中至少有一个 `message` 属性：

```js
this.warn('hmm...');
// 等价于
this.warn({
	message: 'hmm...',
	pluginCode: 'CODE_TO_IDENTIFY_LOG',
	meta: 'Additional plugin specific information'
});
```

我们鼓励你使用一个带有 `pluginCode` 属性的对象，因为这将允许用户在 [`onLog`](../configuration-options/index.md#onlog) 处理程序中轻松过滤这些日志。如果需要添加其他信息，可以使用 `meta` 属性。如果日志包含 `code` 并且尚未具有 `pluginCode` 属性，则将其重命名为 `pluginCode`，因为 Rollup 总是会为插件警告添加一个 `code`，值为 `PLUGIN_WARNING`。要防止此行为，插件可以使用传递给 [`buildStart`](#buildstart) 钩子的标准化 `onLog` 选项。从插件调用此选项不会在将日志传递给插件 `onLog` 处理程序和 `onLog` 或 `onwarn` 处理程序时更改属性。

如果需要执行昂贵的计算来生成日志，也可以传递返回 `string` 或 `RollupLog` 对象的函数。如果日志未被 [`logLevel`](../configuration-options/index.md#loglevel) 选项过滤，则仅调用此函数。

```js
// 仅在 logLevel 设置为 "debug" 时才会运行
this.debug(() => generateExpensiveDebugLog());
```

当在 `transform` 钩子中使用时，当前模块的 `id` 也将被添加，并且可以提供 `position`。这是一个字符索引或文件位置，它将用于使用 `pos`、`loc`（标准的 `{ file, line, column }` 对象）和 `frame`（显示位置的代码片段）增强日志。

如果 [`logLevel`](../configuration-options/index.md#loglevel) 选项设置为 `"silent"`，则此方法不会执行任何操作。

## 文件 URLs {#file-urls}

<<<<<<< HEAD
要在 JS 代码中引用文件 URL 引用，请使用 `import.meta.ROLLUP_FILE_URL_referenceId` 替换。这将生成依赖于输出格式的代码，并生成指向目标环境中产出的文件的 URL。请注意，除了 CommonJS 和 UMD 之外的所有格式都假定它们在浏览器环境中运行，其中 `URL` 和 `document` 可用。
=======
To reference a file URL reference from within JS code, use the `import.meta.ROLLUP_FILE_URL_referenceId` replacement. This will generate code that depends on the output format and generates a URL that points to the emitted file in the target environment.

For `iife`, `umd` and CommonJS output in browsers, the URL is resolved against the URL of the currently executing script, falling back to `document.baseURI`. For `amd`, the path is resolved via `require.toUrl` and the result against `document.baseURI`, so an injected `<base>` affects it whenever the loader returns relative URLs, which RequireJS does unless `baseUrl` is absolute. ES modules and SystemJS instead use the module URL provided by the runtime or loader and are not affected. The script URL is only available while the chunk executes: when an emitted file URL is resolved later, for example in an asynchronous callback, `document.currentScript` is `null` and the path is resolved relative to the document instead of the chunk. In contrast, `import.meta.url` in `iife`, `umd` and CommonJS output captures the executing script once, when the chunk's code starts running, so later reads still return the script URL, although reading its `src` still follows the current document base URL. If no script with a `src` is executing at that point — for example when an AMD loader runs the `umd` factory after the script has executed, or when CommonJS code is required lazily — the chunk's file name is resolved against `document.baseURI`.

::: warning

Browsers resolve the `src` of a script element against the document base URL that is active when it is read, not against the URL the script was loaded from. An attacker who can inject a `<base>` element — plain HTML is enough, no script execution required — can therefore make the generated code resolve emitted files against their origin. If such a URL is used to load a script, that script runs in your page.

Restrict `<base>` elements with a `base-uri` Content Security Policy such as `base-uri 'none'`, and strip `<base>` from untrusted HTML. Alternatively, resolve against an explicit absolute URL: use [`resolveFileUrl`](#resolvefileurl) for emitted files and [`resolveImportMeta`](#resolveimportmeta) for `import.meta.url`, as neither hook covers the other's references. You can also emit ES modules or SystemJS instead. Avoid passing URLs derived from `import.meta.url` or emitted files to script loading APIs.

:::
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

以下示例将检测 `.svg` 文件的导入，将导入的文件作为资源产出，并返回它们的 URL，例如用作 `img` 标签的 `src` 属性：

```js twoslash
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function svgResolverPlugin() {
	return {
		name: 'svg-resolver',
		resolveId(source, importer) {
			if (source.endsWith('.svg')) {
				return path.resolve(path.dirname(importer), source);
			}
		},
		load(id) {
			if (id.endsWith('.svg')) {
				const referenceId = this.emitFile({
					type: 'asset',
					name: path.basename(id),
					source: fs.readFileSync(id)
				});
				return `export default import.meta.ROLLUP_FILE_URL_${referenceId};`;
			}
		}
	};
}
```

用法：

```js
import logo from '../images/logo.svg';
const image = document.createElement('img');
image.src = logo;
document.body.appendChild(image);
```

有时，引用此静态资源的代码只会有条件地使用，如以下示例所示：

```js
import logo from '../images/logo.svg';
if (COMPILER_FLAG) {
	const image = document.createElement('img');
	image.src = logo;
	document.body.appendChild(image);
}
```

如果插件将 `COMPLIER_FLAG` 替换为 `false`，那么我们将得到一个意外的结果：未引用的静态资源仍然会被产出但未使用。我们可以通过在调用 [`this.emitFile`](#this-emitfile) 时将 `needsCodeReference` 设置为 `true` 来解决这个问题，如下面的代码所示：

```js twoslash
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function svgResolverPlugin() {
	return {
		/* ... */
		load(id) {
			if (id.endsWith('.svg')) {
				const referenceId = this.emitFile({
					type: 'asset',
					name: path.basename(id),
					needsCodeReference: true,
					source: fs.readFileSync(id)
				});
				return `export default import.meta.ROLLUP_FILE_URL_${referenceId};`;
			}
		}
	};
}
```

现在，只有在代码中实际使用引用 `import.meta.ROLLUP_FILE_URL_referenceId` 时，静态资源才会添加到产物中。

类似于静态资源，产出的块也可以通过 `import.meta.ROLLUP_FILE_URL_referenceId` 从 JS 代码中引用。

以下示例将检测以 `register-paint-worklet:` 为前缀的导入，并生成必要的代码和单独的块以生成 CSS 绘制工作流。请注意，这仅适用于现代浏览器，并且仅在输出格式设置为 `es` 时才有效。

```js twoslash
const REGISTER_WORKLET = 'register-paint-worklet:';

// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function registerPaintWorkletPlugin() {
	return {
		name: 'register-paint-worklet',
		load(id) {
			if (id.startsWith(REGISTER_WORKLET)) {
				return `CSS.paintWorklet.addModule(import.meta.ROLLUP_FILE_URL_${this.emitFile(
					{
						type: 'chunk',
						id: id.slice(REGISTER_WORKLET.length)
					}
				)});`;
			}
		},
		resolveId(source, importer) {
			// 我们去掉前缀，将所有内容解析为绝对 ID，
			// 然后再添加前缀。
			// 这样可以确保你可以使用相对导入来定义工作流
			if (source.startsWith(REGISTER_WORKLET)) {
				return this.resolve(
					source.slice(REGISTER_WORKLET.length),
					importer
				).then(resolvedId => REGISTER_WORKLET + resolvedId.id);
			}
			return null;
		}
	};
}
```

用法：

```js
// main.js
import 'register-paint-worklet:./worklet.js';
import { color, size } from './config.js';
document.body.innerHTML += `<h1 style="background-image: paint(vertical-lines);">color: ${color}, size: ${size}</h1>`;

// worklet.js
import { color, size } from './config.js';
registerPaint(
	'vertical-lines',
	class {
		paint(ctx, geom) {
			for (let x = 0; x < geom.width / size; x++) {
				ctx.beginPath();
				ctx.fillStyle = color;
				ctx.rect(x * size, 0, 2, geom.height);
				ctx.fill();
			}
		}
	}
);

// config.js
export const color = 'greenyellow';
export const size = 6;
```

如果你构建上诉代码，则主块和工作块都将通过共享块从 `config.js` 共享代码。这使我们能够利用浏览器缓存来减少传输数据并加快加载工作块的速度。

你也可以使用 `import.meta.ROLLUP_FILE_URL_OBJ_referenceId` 直接获取一个 URL 对象，而不是一个字符串。当你需要 URL 对象本身时，这会更高效，因为它避免了重复创建对象：

```js
// 使用 ROLLUP_FILE_URL（返回字符串，需要通过 new URL() 包装使用）
const urlString = import.meta.ROLLUP_FILE_URL_referenceId;
const urlObject = new URL(urlString);

// 使用 ROLLUP_FILE_URL_OBJ（直接返回 URL 对象）
const urlObject = import.meta.ROLLUP_FILE_URL_OBJ_referenceId;
```

## 转换器 {#Transformers}

<<<<<<< HEAD
转换器插件（即返回 `transform` 函数以进行例如转换非 JS 文件的转换器）应支持 `options.include` 和 `options.exclude`，两者都可以是 minimatch 模式或 minimatch 模式数组。如果省略 `options.include` 或其长度为零，则默认情况下应包括文件；否则，只有 ID 与其中一个模式匹配时才应包括它们。

如果 `transform` 钩子返回一个对象，则还可以包括一个 `ast` 属性。只有在你知道自己在做什么时才使用此功能。请注意，仅使用转换链中的最后一个 AST（如果有转换，则由 `load` 钩子生成的任何 AST 都将被丢弃以进行转换模块）。
=======
Transformer plugins (i.e. those that return a `transform` function for e.g. transpiling non-JS files) should support `options.include` and `options.exclude`, both of which can be a minimatch pattern or an array of minimatch patterns. If `options.include` is omitted or of zero length, files should be included by default; otherwise they should only be included if the ID matches one of the patterns. Implement this with the hook `filter` as described in [Hook filters](#hook-filters).

Return transformed code and a source map rather than an `ast`; see [Parsing, ASTs, and code editing](#parsing-asts-and-code-editing) and [Returning ASTs from Hooks](#returning-asts-from-hooks).
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

### 转换器示例 {#example-transformer}

<<<<<<< HEAD
（使用 [@rollup/pluginutils](https://github.com/rollup/plugins/tree/master/packages/pluginutils) 获取常用函数，并按推荐方式实现转换器。）
=======
Use [@rollup/pluginutils](https://github.com/rollup/plugins/tree/master/packages/pluginutils) for helpers Rollup does not provide, such as `dataToEsm` or `makeLegalIdentifier`.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

```js twoslash
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function transformCodePlugin(options = {}) {
	return {
		name: 'transform-code',
<<<<<<< HEAD
		transform(code, id) {
			if (!filter(id)) return;

			// 进行转换。。。
			return {
				code: generatedCode,
				map: generatedSourceMap
			};
=======
		transform: {
			filter: {
				id: {
					include: options.include,
					exclude: options.exclude
				}
			},
			handler(code) {
				// proceed with the transformation...
				return {
					code: generatedCode,
					map: generatedSourceMap
				};
			}
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8
		}
	};
}
```

### 源代码转换 {#source-code-transformations}

<<<<<<< HEAD
如果插件转换源代码，则应自动生成 sourcemap，除非有特定的 `sourceMap: false` 选项。Rollup 仅关心 `mappings` 属性（对于索引 sourcemap，则是 `sections` 属性）；其他所有内容都会自动处理。[magic-string](https://github.com/Rich-Harris/magic-string) 提供了一种简单的方法来为添加或删除代码片段等基本转换生成这样的映射。
=======
If a plugin transforms source code, it should generate a sourcemap automatically, unless there's a specific `sourceMap: false` option. Rollup reads the `mappings` property (or, for an index source map, its `sections`), the `names` those mappings refer to and, for the bottom-most map of a module, the `scopes` of its regular source maps; everything else is handled automatically, and the `scopes` and `ranges` of the bundle are generated from that. For simple edits, use Rollup's built-in code editor (see [Parsing, ASTs, and code editing](#parsing-asts-and-code-editing)), which also maps the parts of the code you did not edit.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

如果没有生成 sourcemap 的意义（例如 [rollup-plugin-string](https://github.com/TrySound/rollup-plugin-string)），则返回一个空的 sourcemap：

```js
return {
	code: transformedCode,
	map: { mappings: '' }
};
```

如果你不想转换代码，则可以通过返回 `null` 来保留现有的 sourcemap：

```js
return {
	code: transformedCode,
	map: null
};
```

如果你创建了一个你认为对他人有用的插件，请将其发布到 NPM 并将其提交到 [github.com/rollup/awesome](https://github.com/rollup/awesome)！

<<<<<<< HEAD
## 合成命名导出 {#synthetic-named-exports}
=======
## Working with ASTs

Rollup uses Abstract Syntax Trees (ASTs) to parse and analyze JavaScript code.

### Lazy AST Generation

For performance reasons, some ASTs returned by Rollup are generated lazily. A lazy node decodes its properties from Rollup's internal binary representation when they are accessed, so parts of the AST that are never read are never materialized. Within one AST, child nodes and decoded strings are cached, so repeated access returns the same node objects.

Lazy ASTs are a read-only view of that representation. Mutating nodes, adding properties, freezing them, or reading them through a `Proxy` or through an object inheriting from a node is not supported.

Lazy properties are not own properties, so `Object.keys`, spread and `JSON.stringify` miss most of them, including `type` and all child nodes. Use property access instead.

[`this.parse`](#this-parse) and the standalone [`parseAst`](../javascript-api/index.md#accessing-the-parser) / [`parseAstAsync`](../javascript-api/index.md#accessing-the-parser) helpers return fully materialized plain JavaScript objects (eager ASTs). If you need a lazy AST from code, use [`parseLazyAst` or `parseLazyAstAsync`](../javascript-api/index.md#accessing-the-parser) instead.

### Parent links

Nodes of a lazy AST have a `parent` property that points to the containing node. This includes nodes passed to a [`parseAndWalk`](#this-parseandwalk) visitor.

Each node has exactly one parent. Shorthand property keys and unaliased import and export specifier names are separate nodes with the same range as their counterpart, so a shorthand key's `parent` is its `Property` and a specifier name's `parent` is its specifier.

### Accessing ASTs from Module Info

When you access the `ast` property of a module via [`this.getModuleInfo`](#this-getmoduleinfo) or in the [`moduleParsed`](#moduleparsed) hook, you always receive a fresh "lazy" AST. This means:

```js twoslash
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function examplePlugin() {
	return {
		name: 'example',
		moduleParsed(moduleInfo) {
			// This is a fresh lazy AST
			const ast1 = moduleInfo.ast;

			// Getting the AST again returns another fresh lazy AST
			const ast2 = this.getModuleInfo(moduleInfo.id).ast;

			// ast1 and ast2 are different objects
			console.log(ast1 === ast2); // false

			// If you need to use the AST later, store a reference
			this.astCache = this.astCache || new Map();
			this.astCache.set(moduleInfo.id, ast1);
		}
	};
}
```

### Known AST nodes and TypeScript support

When using TypeScript, all Rollup ASTs will be fully typed. Valid node types are any [ESTree-compatible](https://github.com/estree/estree) AST node types known to Rollup. Lazy ASTs are typed as `ast.LazyNode<T>`, and `ast.ParentOf<T>` is the union of node types that can contain a `T`. Each node type also has a named lazy interface such as `ast.LazyIdentifier`, which is what emitted declaration files refer to. See [src/rollup/ast-types.d.ts](https://github.com/rollup/rollup/blob/master/src/rollup/ast-types.d.ts) for a full list of all node types and interfaces currently supported by Rollup.

### Returning ASTs from Hooks

::: warning

CHANGED RECOMMENDATION In contrast to previous versions of Rollup, where it was recommended to return an AST if you had already generated one to avoid double parsing, **this recommendation has been reversed**. You should now avoid returning ASTs from the [`load`](#load) and [`transform`](#transform) hooks even if you have already generated one, as Rollup must serialize the AST into its internal binary format before it can be used, which carries significant overhead.

:::

The [`load`](#load) and [`transform`](#transform) hooks allow you to return an `ast` property alongside the transformed code. However, **this should only be done in exceptional cases** where you need a hand-crafted AST to e.g. make Rollup consume otherwise unparseable code. Note that only the last AST in a chain of transforms is used, and any AST returned by `load` is discarded once a `transform` hook transforms the module.

- **Additional properties** on AST nodes that are unknown to Rollup will not be serialized and will be lost
- **Missing properties** that Rollup expects are only acceptable if they are optional in Rollup's AST format, or if they are arrays, in which case Rollup will treat them as empty.

## Synthetic named exports
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

可以通过为 [`resolveId`](#resolveid)、[`load`](#load) 或 [`transform`](#transform) 钩子中的模块设置 `syntheticNamedExports` 选项来指定缺少导出的回退导出。如果对于 `syntheticNamedExports` 使用字符串值，则此模块将回退到给定名称的命名导出的属性以解析任何缺少的命名导出：

**dep.js: (`{syntheticNamedExports: '__synthetic'}`)**

```js
export const foo = 'explicit';
export const __synthetic = {
	foo: 'foo',
	bar: 'bar'
};
```

**main.js:**

```js
import { foo, bar, baz, __synthetic } from './dep.js';

// 输出 "explicit"，因为非合成导出优先
console.log(foo);

// 输出 "bar", 从__synthetic中选择属性
console.log(bar);

// 输出 "undefined"
console.log(baz);

// 输出 "{foo:'foo',bar:'bar'}"
console.log(__synthetic);
```

当用作入口点时，只有显式导出将被公开。对于 `syntheticNamedExports` 的字符串值，即使在示例中的合成回退导出 `__synthetic` 也不会被公开。但是，如果值为 `true`，则默认导出将被公开。这是 `syntheticNamedExports: true` 和 `syntheticNamedExports: 'default'` 之间唯一的显着区别。

## 导入属性 {#import-attributes}

ECMAScript 标准允许在导入上指定 [导入属性](https://github.com/tc39/proposal-import-attributes) 以自定义模块的加载方式。例如：

```js
import data from './data.json' with { type: 'json' };
import('./utils.js').then(utils => utils.process(data));
```

Rollup 在插件钩子中提供对这些属性的访问，允许插件根据导入属性以不同的方式处理模块。

<<<<<<< HEAD
### 在插件中访问导入属性 {#accessing-import-attributes-in-plugins}
=======
### Module identity

Import attributes are part of a module's identity. If the same resolved raw id is imported with different attributes, Rollup creates separate modules with separate module ids. Internally, the generated `id` is based on the `rawId` with the attributes appended as a single `attributes` URL search parameter containing the URI-encoded JSON representation of the sorted attributes, e.g. a raw id of `./logo.png` with `{ size: '100' }` becomes `./logo.png?attributes=%7B%22size%22%3A%22100%22%7D`.

Internally, Rollup tracks three different identifiers for each module:

- **`rawId`**: the resolved module id without import attributes, returned by [`resolveId`](#resolveid) and corresponding to the file or virtual module on disk. It is what [`load`](#load) uses to read from the file system, what Rollup adds to its watch list, and what is exposed as [`moduleInfo.rawId`](#this-getmoduleinfo), the `rawId` of the entries of `importedIdResolutions` / `dynamicallyImportedIdResolutions` and `RenderedModule.rawId` (the values of `modules` on the output chunk, see [`generateBundle`](#generatebundle) and [`renderChunk`](#renderchunk)). Function-form [`external`](../configuration-options/index.md#external), [`output.globals`](../configuration-options/index.md#output-globals), and [`output.paths`](../configuration-options/index.md#output-paths) receive the `rawId` together with the `attributes` so they can key on either. For modules without import attributes, `rawId` and `id` (below) are identical.
- **`attributes`**: the import attributes (`Record<string, string>`) that were applied to this module, where an empty object means "no import attributes". Exposed on [`moduleInfo.attributes`](#this-getmoduleinfo), `RenderedModule.attributes`, and `facadeModuleAttributes` on the `PreRenderedChunk` / `RenderedChunk` types (see [`generateBundle`](#generatebundle) and [`renderChunk`](#renderchunk)).
- **`id`**: the composite module identifier (also called composite id) Rollup uses internally, derived from `rawId` and `attributes` as described above, so importing the same `rawId` with different `attributes` yields different `id` values and thus different modules. It appears in [`moduleInfo.id`](#this-getmoduleinfo), `moduleInfo.importers` and `moduleInfo.dynamicImporters`, `importedIds` / `dynamicallyImportedIds` as well as the `id` of the entries of `importedIdResolutions` / `dynamicallyImportedIdResolutions`, `moduleIds` on the output chunk (see [`generateBundle`](#generatebundle)), and in error and warning messages. It is also what the `importer` parameter of the [`resolveId`](#resolveid) and [`resolveDynamicImport`](#resolvedynamicimport) hooks receives for modules that were themselves imported with attributes.

Because the `importer` parameter may contain the `?attributes=` suffix, plugins that compare, parse, or pattern-match the importer should prefer the `importerRawId` option (which is always the id without attributes) when they need the underlying file or virtual id. Use `importerAttributes` to get the importing module's own import attributes.

Default chunk names are derived from `rawId` so encoded import attributes do not become part of generated file names.

::: warning

Do not use `?attributes=` in your own module ids

Module ids that your plugin creates itself, e.g. for virtual modules returned from [`resolveId`](#resolveid), must not contain an `attributes` search parameter (use a different name such as `?my-plugin=...` for plugin-specific metadata), as Rollup would mistake them for composite ids. This does not apply to composite ids that Rollup produced, such as `moduleInfo.id` or a `ResolvedImport`, which can be passed as they are to e.g. [`this.load`](#this-load) or [`this.emitFile`](#this-emitfile) and returned from [`resolveId`](#resolveid) or [`resolveDynamicImport`](#resolvedynamicimport).

:::

### Accessing import attributes in plugins
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

当导入带有属性的模块时，这些属性会在多个钩子中提供给插件：

<<<<<<< HEAD
- 在 [`resolveId`](#resolveid) 钩子中，`options.attributes` 包含导入属性，`options.importerAttributes` 包含导入模块的属性。
- 在 [`load`](#load) 钩子中，`options.attributes` 包含首次导入模块时使用的导入属性。
- 在 [`transform`](#transform) 钩子中，`options.attributes` 包含导入属性。
- 在 [`shouldTransformCachedModule`](#shouldtransformcachedmodule) 钩子中，`attributes` 字段包含导入属性。
- 在 [`resolveDynamicImport`](#resolvedynamicimport) 钩子中，`options.attributes` 包含动态导入的导入属性，`options.importerAttributes` 包含导入模块的属性。
- 在 [`renderDynamicImport`](#renderdynamicimport) 钩子中，`targetModuleAttributes` 包含已解析动态导入目标的导入属性。
- 在 [`resolveFileUrl`](#resolvefileurl) 钩子中，`options.attributes` 包含引用此文件的模块的导入属性。
- 在 [`resolveImportMeta`](#resolveimportmeta) 钩子中，`options.attributes` 包含模块的导入属性。
- 在 [`moduleParsed`](#moduleparsed) 钩子中，`moduleInfo.attributes` 包含导入属性。
=======
- In the [`resolveId`](#resolveid) hook, `options.attributes` contains the import attributes, and `options.importerAttributes` contains the attributes of the importing module.
- In the [`load`](#load) hook, `options.attributes` contains the import attributes.
- In the [`transform`](#transform) hook, `options.attributes` contains the import attributes.
- In the [`shouldTransformCachedModule`](#shouldtransformcachedmodule) hook, the `attributes` field contains the import attributes.
- In the [`resolveDynamicImport`](#resolvedynamicimport) hook, `options.attributes` contains the import attributes from the dynamic import, and `options.importerAttributes` contains the attributes of the importing module.
- In the [`renderDynamicImport`](#renderdynamicimport) hook, `options.moduleAttributes` contains the import attributes of the importing module, and `options.targetModuleAttributes` contains the import attributes of the resolved dynamic import target.
- In the [`resolveFileUrl`](#resolvefileurl) hook, `options.moduleAttributes` contains the import attributes of the module that references the file.
- In the [`resolveImportMeta`](#resolveimportmeta) hook, `options.moduleAttributes` contains the import attributes of the module.
- In the [`moduleParsed`](#moduleparsed) hook, `moduleInfo.attributes` contains the import attributes.
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8

### 使用导入属性自定义模块处理 {#using-import-attributes-to-customize-module-handling}

一个常见的用例是根据导入属性以不同的方式处理 JSON 或样式表等资源：

```js twoslash
import { resolve, dirname } from 'node:path';

// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function customAssetsPlugin() {
	return {
		name: 'custom-assets',
		resolveId(source, _importer, options) {
			if (options.attributes.type === 'json' && options.importerRawId) {
				return resolve(dirname(options.importerRawId), source);
			}
		},
		async load(_id, options) {
			if (options.attributes.type === 'json') {
				this.addWatchFile(options.rawId);
				const content = await this.fs.readFile(options.rawId, {
					encoding: 'utf8'
				});
				return `export default ${content}`;
			}
			return null;
		}
	};
}
```

### Passing attributes when resolving modules

你可以在通过 [`this.resolve`](#this-resolve) 手动解析模块时传递 `attributes` 参数，以模拟解析带有特定属性的导入：

```js twoslash
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function proxyPlugin() {
	return {
		name: 'proxy',
		async resolveId(source, importer, options) {
			// 检查如何使用特定属性解析
			const jsonResolution = await this.resolve(source, importer, {
				...options,
				attributes: { type: 'json' }
			});

			if (jsonResolution && !jsonResolution.external) {
				// 特殊处理 JSON 导入
				return source + '?treated-as-json';
			}
			return null;
		}
	};
}
```

## 插件间通信 {#inter-plugin-communication}

在使用许多专用插件时，可能需要无关插件能够在构建期间交换信息。Rollup 通过几种机制使这成为可能。

### 自定义解析器选项 {#custom-resolver-options}

假设你有一个插件，应根据另一个插件生成的导入方式将导入解析为不同的 ID。实现此目的的一种方法是将导入重写为使用特殊代理 ID，例如，在 CommonJS 文件中通过 `require("foo")` 进行转换的导入可以成为具有特殊 ID `import "foo?require=true"` 的常规导入，以便解析器插件知道这一点。

然而，这里的问题是，这个代理 ID 可能会导致意外的副作用，因为它实际上并不对应于一个文件。此外，如果 ID 是由插件 `A` 创建的，并且解析发生在插件 `B` 中，则会在这些插件之间创建一个依赖关系，以便 `A` 无法在没有 `B` 的情况下使用。

自定义解析器选项提供了一种解决方案，允许在通过 `this resolve` 手动解析模块时为插件传递附加选项。这发生在不更改 ID 的情况下，因此如果目标插件不存在，则不会影响其他插件正确解析模块的能力。

```js twoslash
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function requestingPlugin() {
	return {
		name: 'requesting',
		async buildStart() {
			const resolution = await this.resolve('foo', undefined, {
				custom: { resolving: { specialResolution: true } }
			});
			console.log(resolution.id); // "special"
		}
	};
}

// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function resolvingPlugin() {
	return {
		name: 'resolving',
		resolveId(id, importer, { custom }) {
			if (custom.resolving?.specialResolution) {
				return 'special';
			}
			return null;
		}
	};
}
```

请注意，自定义选项应使用与解析插件的插件名称相对应的属性添加。解析插件有责任指定它所支持的选项。

### 自定义模块元数据 {#custom-module-meta-data}

插件可以使用 [`resolveId`](#resolveid)、[`load`](#load) 和 [`transform`](#transform) 钩子通过自己和其他插件为模块添加自定义元数据，并通过 [`this.getModuleInfo`](#this-getmoduleinfo)、[`this.load`](#this-load) 和 [`moduleParsed`](#moduleparsed) 钩子访问该元数据。此元数据应始终是可 JSON.stringify 的，并将在缓存中持久化，例如在监视模式下。

```js twoslash
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function annotatingPlugin() {
	return {
		name: 'annotating',
		transform(code, id) {
			if (thisModuleIsSpecial(code, id)) {
				return { meta: { annotating: { special: true } } };
			}
		}
	};
}

// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function readingPlugin() {
	let parentApi;
	return {
		name: 'reading',
		buildEnd() {
			const specialModules = Array.from(this.getModuleIds()).filter(
				id => this.getModuleInfo(id).meta.annotating?.special
			);
			// 用 specialModules 做一些工作
		}
	};
}
```

请注意，添加或修改数据的插件应使用与插件名称相对应的属性，例如在此示例中为 `annotating`。另一方面，任何插件都可以通过 `this.getModuleInfo` 读取其他插件的所有元数据。

如果多个插件添加元数据或在不同的钩子中添加元数据，则这些 `meta` 对象将被浅合并。这意味着如果插件 `first` 在 `resolveId` 钩子中添加了 `{meta: {first: {resolved: "first"}}}`，在 `load` 钩子中添加了 `{meta: {first: {loaded: "first"}}}`，而插件 `second` 在 `transform` 钩子中添加了 `{meta: {second: {transformed: "second"}}}`，则生成的 `meta` 对象将是 `{first: {loaded: "first"}, second: {transformed: "second"}}`。这里 `resolveId` 钩子的结果将被 `load` 钩子的结果覆盖，因为该插件都将它们存储在其 `first` 顶级属性下。另一方面，另一个插件的 `transform` 数据将放在其旁边。

模块的 `meta` 对象在 Rollup 开始加载模块时创建，并在模块的每个生命周期钩子中更新。如果你存储对此对象的引用，则还可以手动更新它。要访问尚未加载的模块的元数据对象，可以通过 [`this.load`](#this-load) 触发其创建和加载该模块：

```js twoslash
// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function plugin() {
	return {
		name: 'test',
		buildStart() {
			// 触发加载模块。
			// 我们也可以在这里传递一个初始的“meta”对象，
			// 但如果模块已经通过其他方式加载，则会被忽略
			this.load({ id: 'my-id' });
			// 现在模块信息可用，
			// 我们不需要等待 this.load
			const meta = this.getModuleInfo('my-id').meta;
			// 现在我们也可以手动修改 meta
			meta.test = { some: 'data' };
		}
	};
}
```

### 插件间的直接通信 {#direct-plugin-communication}

对于任何其他类型的插件间通信，我们推荐以下模式。请注意，`api` 永远不会与任何即将推出的插件钩子冲突。

<!-- prettier-ignore-start -->
```js twoslash
/** @typedef {{ doSomething(...args: any[]): void }} ParentPluginApi */

/** @returns {import('rollup').Plugin<ParentPluginApi>} */
// ---cut---
function parentPlugin() {
	return {
		name: 'parent',
		api: {
			//...暴露给其他插件的方法和属性
			doSomething(...args) {
				// 做一些有趣的事情
			}
		}
		// ...插件钩子
	};
}

// ---cut-start---
/** @returns {import('rollup').Plugin} */
// ---cut-end---
function dependentPlugin() {
// ---cut-start---
	/** @type {ParentPluginApi} */
// ---cut-end---
	let parentApi;
	return {
		name: 'dependent',
		buildStart({ plugins }) {
			const parentName = 'parent';
// ---cut-start---
			/** @type {import('rollup').Plugin<ParentPluginApi> | undefined} */
// ---cut-end---
			const parentPlugin = plugins.find(
				plugin => plugin.name === parentName
			);
			if (!parentPlugin) {
				// 或者如果是可选的，可以静默处理
				throw new Error(
					`This plugin depends on the "${parentName}" plugin.`
				);
			}
			// 现在你可以在后续钩子中访问 API 方法
			parentApi = parentPlugin.api;
		},
		transform(code, id) {
			if (thereIsAReasonToDoSomething(id)) {
				parentApi.doSomething(id);
			}
		}
	};
}
```
<!-- prettier-ignore-end -->
