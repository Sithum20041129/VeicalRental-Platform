export {};

declare global {
  interface CustomJwtSessionClaims {
    role?: string;
    metadata?: {
      role?: string;
    };
    publicMetadata?: {
      role?: string;
    };
  }
}
