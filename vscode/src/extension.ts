import { ChildProcess, spawn } from "node:child_process";
import * as vscode from "vscode";
import { LanguageClient, LanguageClientOptions, ServerOptions } from "vscode-languageclient/node";

let client: LanguageClient | undefined;

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  context.subscriptions.push(
    vscode.commands.registerCommand("pogo.run", run),
    vscode.commands.registerCommand("pogo.restart", restart),
    vscode.workspace.onDidChangeConfiguration((e) => (e.affectsConfiguration("pogo.path") ? restart() : undefined)),
  );
  await start();
}

export function deactivate(): Promise<void> | undefined {
  return client?.stop();
}

function command(): string {
  return vscode.workspace.getConfiguration("pogo").get<string>("path") || "pogo";
}

async function start(): Promise<void> {
  const server: ServerOptions = { command: command(), args: ["lsp"] };
  const options: LanguageClientOptions = {
    documentSelector: [
      { language: "p", scheme: "file" },
      { language: "p", scheme: "untitled" },
    ],
    initializationOptions: { runTests: true },
    synchronize: { fileEvents: vscode.workspace.createFileSystemWatcher("**/{*.p,*.pproj,.pogo.yml,.pogo.yaml}") },
  };
  client = new LanguageClient("pogo", "pogo", server, options);
  try {
    await client.start();
  } catch (err) {
    client = undefined;
    const settings = "Open Settings";
    const picked = await vscode.window.showErrorMessage(
      `"${command()} lsp" doesn't start, so P files only get colours. Install pogo 0.1.0 or later, or set pogo.path to it. (${err})`,
      settings,
    );
    if (picked === settings) {
      await vscode.commands.executeCommand("workbench.action.openSettings", "pogo.path");
    }
  }
}

async function restart(): Promise<void> {
  const old = client;
  client = undefined;
  await old?.dispose();
  await start();
}

/** What the button beside a test asks for: `pogo args...` in cwd. */
interface Run {
  title: string;
  cwd: string;
  args: string[];
}

async function run(what: Run): Promise<void> {
  await vscode.workspace.saveAll(false); // pogo reads the files, not the editor
  const task = new vscode.Task(
    { type: "pogo", id: `pogo ${what.args.join(" ")}` },
    vscode.TaskScope.Workspace,
    what.title,
    "pogo",
    new vscode.CustomExecution(async () => new Output(what)),
    "$pogo",
  );
  task.presentationOptions = { reveal: vscode.TaskRevealKind.Always, panel: vscode.TaskPanelKind.Dedicated, clear: true, echo: false };
  await vscode.tasks.executeTask(task);
}

/** Runs pogo and shows what it prints. In a terminal of its own, VS Code says "failed to launch" when pogo finds a bug at once. */
class Output implements vscode.Pseudoterminal {
  private readonly write = new vscode.EventEmitter<string>();
  private readonly ended = new vscode.EventEmitter<number>();
  readonly onDidWrite = this.write.event;
  readonly onDidClose = this.ended.event;
  private pogo?: ChildProcess;

  constructor(private readonly what: Run) {}

  open(): void {
    const started = Date.now();
    let printed = "";
    const show = (text: string) => {
      printed += text;
      this.write.fire(text.replace(/\r?\n/g, "\r\n"));
    };
    this.write.fire(`> ${[command(), ...this.what.args].join(" ")}\r\n\r\n`);
    const pogo = (this.pogo = spawn(command(), this.what.args, { cwd: this.what.cwd, stdio: ["ignore", "pipe", "pipe"] }));
    pogo.stdout.setEncoding("utf8").on("data", show);
    pogo.stderr.setEncoding("utf8").on("data", show);
    pogo.on("error", (err) => show(`${command()} doesn't start: ${err.message}\n`));
    pogo.on("close", (code) => {
      // An error marked in the code already shows that the run found something; VS Code adds a line for any code but 0.
      if ((code === 1 || code === 3) && /\.p:\d+:\d+: /.test(printed)) code = 0;
      // Within its first half second, VS Code takes any other code for a failed launch.
      setTimeout(() => this.ended.fire(code ?? 130), code === 0 ? 0 : started + 1000 - Date.now());
    });
  }

  close(): void {
    this.pogo?.kill();
  }

  handleInput(key: string): void {
    if (key === "\x03") this.pogo?.kill("SIGINT");
  }
}
