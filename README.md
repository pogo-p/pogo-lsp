# pogo-lsp

Editor support for [P](https://p-org.github.io/P/), with [pogo](https://github.com/pogo-p/pogo).

- **The language server** is a command of pogo itself, `pogo lsp`. It uses the parser that `pogo check` and `pogo verify` use, so the
  editor and the command line always agree.
- **The editor extensions** are here. They start `pogo lsp`, colour `.p` files and run tests.

| Editor | |
|---|---|
| VS Code | the extension [P (pogo)](https://marketplace.visualstudio.com/items?itemName=pogo-p.pogo-lsp), from [vscode/](vscode/README.md) |
| Neovim and others | no extension needed: [set up `pogo lsp`](https://github.com/pogo-p/pogo/blob/main/docs/learn-p.md#in-your-editor) |

## Working on the VS Code extension

```sh
cd vscode
pnpm install
pnpm test            # types, and the colours against test/*.p
pnpm run build && pnpm run test:editor   # in a real VS Code without a window; needs `code`, and pogo on the PATH and checked out beside this repo
pnpm run package      # pogo-lsp-0.1.0.vsix; install it with: code --install-extension pogo-lsp-0.1.0.vsix
```

When pogo's language gains a word, add it to `vscode/syntaxes/p.tmLanguage.json` and to `vscode/test/`.
