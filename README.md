# pogo-lsp

Editor support for [P](https://p-org.github.io/P/), with [pogo](https://github.com/pogo-p/pogo). Nothing to install yet.

- **The language server** is a command of pogo itself, `pogo lsp`. It uses the parser that `pogo check` and `pogo verify` use, so the
  editor and the command line always agree.
- **The editor extensions** are here. They start `pogo lsp`, colour `.p` files and run tests. VS Code comes first.

Planned: errors and warnings while you type, go to definition, hover, completion, an outline, colours for proofs too, and a run
button beside each `test`.

Until then, see [In your editor](https://github.com/pogo-p/pogo/blob/main/docs/learn-p.md#in-your-editor) in pogo's docs.
