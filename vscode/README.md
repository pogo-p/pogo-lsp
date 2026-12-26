# P for VS Code, with pogo

[P](https://p-org.github.io/P/) is a language for modelling systems of machines that send each other messages.
[pogo](https://github.com/pogo-p/pogo) checks and proves P programs. This extension brings it to the editor:

- **Errors and warnings while you type**, in the code and in proofs. They are the ones `pogo check` prints, but all at once.
- **Go to definition** and **hover**: events, machines, states, variables, fields, invariants, across files.
- **Completion** of what fits: states after `goto`, events after `on`, fields after a dot or in a payload.
- **An outline** of the file, with each machine's states and handlers.
- **Buttons above each `test`**: *Check* tries many random orders, *Check every order* tries them all. A bug is marked in the code.
- **Colours**, for the proof language too.

## You need pogo

[Install pogo](https://github.com/pogo-p/pogo/blob/main/docs/install.md), 0.1.0 or later. It needs neither .NET nor Java. If it isn't on
your PATH, set `pogo.path` to where it is.

## Which files belong together

A program is often several files. The extension checks together:

1. the files that `run.paths` names in a `.pogo.yml` in a directory above, if it sets that;
2. else those that a `.pproj` in a directory above lists, the projects it includes too;
3. else the `.p` files in the same directory.

## Settings

| Setting | |
|---|---|
| `pogo.path` | the `pogo` command: a name on the PATH, or where it is |
| `pogo.trace.server` | logs what the editor and the language server say to each other, to Output > pogo |

If something hangs, run the command *pogo: Restart Language Server*.

P's own extension, Peasy, also handles `.p` files: turn one of the two off.
