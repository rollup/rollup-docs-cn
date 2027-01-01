import alias from '@rollup/plugin-alias';
import { transformerTwoslash } from '@shikijs/vitepress-twoslash';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitepress';
import { moduleAliases } from '../../build-plugins/aliases';
import replaceBrowserModules from '../../build-plugins/replace-browser-modules';
import type { ShikiTransformer } from '../../node_modules/vitepress/node_modules/@shikijs/types/dist/index';
import '../declarations.d';
import { examplesPlugin } from './create-examples';
import { renderMermaidGraphsPlugin } from './mermaid';
import { replacePathPicomatch } from './replace-path-picomatch';
import { transposeTables } from './transpose-tables';
import { buildEnd, callback, transformPageData } from './verify-anchors';

export default defineConfig({
	buildEnd,
	description: '编译 JS 代码',
	head: [
		['link', { href: '/favicon.png', rel: 'icon', type: 'image/png' }],
		['link', { href: '/favicon.png', rel: 'apple-touch-icon', sizes: '128x128' }],
		['link', { href: '/manifest.json', rel: 'manifest' }],
		['meta', { content: '#333333', name: 'theme-color' }],
		['meta', { content: 'yes', name: 'mobile-web-app-capable' }],
		['meta', { content: 'default', name: 'apple-mobile-web-app-status-bar-style' }],
		['meta', { content: 'summary_large_image', name: 'twitter:card' }],
		['meta', { content: '@rollupjs', name: 'twitter:site' }],
		['meta', { content: '@rollupjs', name: 'twitter:creator' }],
		['meta', { content: 'Rollup', name: 'twitter:title' }],
		['meta', { content: 'The JavaScript module bundler', name: 'twitter:description' }],
		['meta', { content: 'https://rollupjs.org/twitter-card.jpg', name: 'twitter:image' }]
	],
	locales: {
		root: { label: '简体中文' },
		zh: { label: 'English', link: 'https://rollupjs.org' }
	},
	markdown: {
		anchor: {
			callback,
			level: 2
		},
		codeTransformers: [
			transformerTwoslash({
				langs: [
					// defaults
					'ts',
					'tsx',
					'js',
					'jsx',
					'json',
					'vue',
					// custom
					'javascript',
					'typescript'
				],
				twoslashOptions: {
					compilerOptions: {
						moduleResolution: 100, // bundler
						// Rollup uses an import assertion in the JavaScript part of the
						// code for the package.json file. This triggers a bug in the
						// TypeScript handling of Twoslash, which by default tries to
						// include not only d.ts files but also any JavaScript files in the
						// compilation.
						// The solution here is to directly resolve rollup to its d.ts file.
						paths: {
							rollup: ['./node_modules/rollup/dist/rollup.d.ts']
						},
						types: ['node']
					}
				}
			}) as ShikiTransformer
		],
		config(md) {
			transposeTables(md);
		},
		linkify: false,
		toc: {
			level: [2, 3, 4]
		}
	},
	themeConfig: {
		algolia: {
			apiKey: '1ad354aec09a57f18f8d9bec8a913e52',
			appId: 'EMNHQTRZYG',
			indexName: 'rollup_docs_CN'
		},
		editLink: {
			pattern: 'https://github.com/rollup/rollup-docs-cn/edit/master/docs/:path',
			text: '在 GitHub 上编辑此页'
		},
		footer: {
			copyright: 'Copyright © 2015-present Rollup 社区贡献者',
			message: '基于 MIT 协议发布'
		},
		logo: '/rollup-logo.svg',
		nav: [
			{ link: '/introduction/', text: '指南' },
			{ link: '/repl/', text: 'repl' },
			{ link: 'https://is.gd/rollup_chat', text: '聊天' },
			{ link: 'https://opencollective.com/rollup', text: 'opencollective' }
		],
		outline: 'deep',
		sidebar: [
			{
				items: [
					{
						link: '/introduction/',
						text: '简介'
					},
					{
						link: '/command-line-interface/',
						text: '命令行接口'
					},
					{
						link: '/javascript-api/',
						text: 'JavaScript API'
					}
				],
				text: '起步'
			},
			{
				items: [
					{
						link: '/tutorial/',
						text: '教程'
					},
					{
						link: '/es-module-syntax/',
						text: 'ES 模块语法'
					},
					{
						link: '/browser/',
						text: '在浏览器中运行 Rollup'
					},
					{
						link: '/faqs/',
						text: '常见问题'
					},
					{
						link: '/troubleshooting/',
						text: '故障排除'
					},
					{
						link: '/security/',
						text: 'Security'
					},
					{
						link: '/rollup-5-announcement/',
						text: 'Rollup 5 Announcement'
					},
					{
						link: '/migration/',
<<<<<<< HEAD
						text: '迁移到 Rollup 4'
=======
						text: 'Migrating to Rollup 5'
>>>>>>> f7aa88266b76c439a5f113999375121c1c7100e8
					},
					{
						link: '/tools/',
						text: '其它工具'
					}
				],
				text: '更多信息'
			},
			{
				items: [
					{
						link: '/configuration-options/',
						text: '配置选项'
					},
					{
						link: '/plugin-development/',
						text: '插件开发'
					}
				],
				text: 'API'
			}
		],
		socialLinks: [
			{ icon: 'github', link: 'https://github.com/rollup/rollup' },
			{ icon: 'mastodon', link: 'https://m.webtoo.ls/@rollupjs' }
		]
	},
	title: 'Rollup 中文文档',
	transformPageData,
	vite: {
		optimizeDeps: { exclude: ['@rollup/pluginutils'] },
		plugins: [
			replacePathPicomatch(),
			replaceBrowserModules(),
			renderMermaidGraphsPlugin(),
			replaceBrowserModules(),
			{
				apply: 'build',
				enforce: 'pre',
				name: 'replace-local-rollup',
				resolveId(source) {
					if (source.includes('/browser-entry')) {
						return false;
					}
				}
			},
			examplesPlugin(),
			alias(moduleAliases) as Plugin
		],
		ssr: { noExternal: ['pinia'] }
	}
});
