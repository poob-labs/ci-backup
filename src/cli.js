// What the workflow runs, `node src/cli.js`: one look, its exit status
// from main (src/watch.js).
import { main } from "./watch.js";

process.exitCode = await main();
