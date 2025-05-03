/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SECRET_ENCRYPT_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
