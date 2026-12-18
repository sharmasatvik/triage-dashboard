import {existsSync, readdirSync} from "node:fs";
import {resolve} from "node:path";
import {spawnSync} from "node:child_process";

const jdk =
  existsSync(".tools") &&
  readdirSync(".tools").find((name) => name.startsWith("jdk21"));
if (!process.env.JAVA_HOME && jdk)
  process.env.JAVA_HOME = resolve(".tools", jdk);

const goals = new Map([
  ["test", "test"],
  ["build", "package"],
  [undefined, "spring-boot:run"],
]);
const goal = goals.get(process.argv[2]);
if (!goal) throw new Error("Usage: node run.mjs [test|build]");
const windows = process.platform === "win32";
if (goal === "test" || goal === "package") {
    const tests = spawnSync(
        process.execPath,
        ["--test", "src/test/webapp/usage-analysis.test.mjs"],
        {stdio: "inherit"},
    );
    if (tests.error) throw tests.error;
    if (tests.status !== 0) process.exit(tests.status ?? 1);
}
const result = spawnSync(
  windows ? "cmd.exe" : "sh",
  windows ? ["/c", "mvnw.cmd", "-ntp", goal] : ["./mvnw", "-ntp", goal],
  { stdio: "inherit" },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
