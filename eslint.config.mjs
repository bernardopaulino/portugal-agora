import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/*
 * Camadas (ver docs/ARQUITETURA.md): data ← lib ← components ← app.
 * Cada camada só importa das que estão abaixo dela; entre pastas usa-se
 * sempre o alias @/ (nunca "../"), para um ficheiro poder mudar de sítio
 * sem partir os imports e as dependências se lerem logo no topo.
 */
const parentImport = {
  group: ["../*"],
  message: 'Entre pastas, importar com o alias "@/..." (ver docs/ARQUITETURA.md).',
};

function layer(...forbidden) {
  return {
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          parentImport,
          ...forbidden.map((name) => ({
            group: [`@/${name}/*`],
            message: `Esta camada não importa de ${name}/ (camadas: data ← lib ← components ← app).`,
          })),
        ],
      },
    ],
  };
}

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  { files: ["data/**/*.{ts,tsx}"], rules: layer("lib", "components", "app") },
  { files: ["lib/**/*.{ts,tsx}"], rules: layer("components", "app") },
  { files: ["components/**/*.{ts,tsx}"], rules: layer("app") },
  { files: ["app/**/*.{ts,tsx}", "proxy.ts"], rules: layer() },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Worker do MapLibre copiado no postinstall (código de terceiros, minificado).
    "public/maplibre/**",
    // Cópias de trabalho locais dos agentes (git worktree).
    ".claude/**",
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
