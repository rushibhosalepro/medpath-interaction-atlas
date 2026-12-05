/// <reference types="vite/client" />

declare module "*.cypher?raw" {
  const source: string;
  export default source;
}