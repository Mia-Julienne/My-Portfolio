/* global require, __dirname */

const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");
const testModules = {
  feedbackRepository: null,
  supabase: null,
  smtpFactory: null,
  revalidatePath: null,
};

globalThis.__portfolioTestModules = testModules;

const resolveFilename = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request.startsWith("@/")) {
    request = path.join(root, "src", request.slice(2));
  }
  return resolveFilename.call(this, request, parent, isMain, options);
};

function compileTypeScript(loadedModule, filename) {
  const source = fs.readFileSync(filename, "utf8");
  const result = ts.transpileModule(source, {
    compilerOptions: {
      esModuleInterop: true,
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: filename,
  });
  loadedModule._compile(result.outputText, filename);
}

Module._extensions[".ts"] = compileTypeScript;
Module._extensions[".tsx"] = compileTypeScript;

const load = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === "server-only") return {};
  if (request === "next/cache") {
    return {
      revalidatePath: (...args) => testModules.revalidatePath?.(...args),
    };
  }
  if (request === "nodemailer") {
    return {
      createTransport: (...args) => {
        if (!testModules.smtpFactory) {
          throw new Error("An SMTP test transport was not configured.");
        }
        return testModules.smtpFactory(...args);
      },
    };
  }
  if (request === "@/lib/feedback-repository" && testModules.feedbackRepository) {
    return testModules.feedbackRepository;
  }
  if (request === "@/lib/supabase/server" && testModules.supabase) {
    return testModules.supabase;
  }
  return load.call(this, request, parent, isMain);
};
