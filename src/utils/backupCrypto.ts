import CryptoJS from "crypto-js";

interface EncryptedBackupEnvelope {
  version: number;
  encrypted: true;
  algorithm: "cryptojs-aes";
  ciphertext: string;
}

function isEncryptedEnvelope(value: unknown): value is EncryptedBackupEnvelope {
  if (!value || typeof value !== "object") {
    return false;
  }

  const record = value as Partial<EncryptedBackupEnvelope>;
  return (
    record.encrypted === true &&
    record.algorithm === "cryptojs-aes" &&
    typeof record.ciphertext === "string"
  );
}

export function encryptBackupJson(rawBackupJson: string, password: string): string {
  const encrypted = CryptoJS.AES.encrypt(rawBackupJson, password).toString();
  const envelope: EncryptedBackupEnvelope = {
    version: 1,
    encrypted: true,
    algorithm: "cryptojs-aes",
    ciphertext: encrypted,
  };
  return JSON.stringify(envelope, null, 2);
}

export function decryptBackupJson(rawInput: string, password: string): string {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawInput);
  } catch {
    throw new Error("Некорректный JSON.");
  }

  if (!isEncryptedEnvelope(parsed)) {
    return rawInput;
  }

  if (!password.trim()) {
    throw new Error("Для зашифрованного бэкапа нужен пароль.");
  }

  const bytes = CryptoJS.AES.decrypt(parsed.ciphertext, password);
  const decrypted = bytes.toString(CryptoJS.enc.Utf8);
  if (!decrypted) {
    throw new Error("Не удалось расшифровать бэкап. Проверьте пароль.");
  }

  return decrypted;
}
