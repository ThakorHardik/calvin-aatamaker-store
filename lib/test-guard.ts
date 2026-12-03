import os from "node:os";
import path from "node:path";
import fs from "node:fs";

export const TEST_MODE_ENV_VAR = "CALVIN_TEST_MODE";
export const TEST_MODE_VALUE = "isolated";

/**
 * Returns true if test isolation mode is active.
 * STRICT SECURITY GUARD:
 * - In production environments, HTTP headers are NEVER trusted.
 * - Test mode can ONLY be activated if the server process was explicitly started with CALVIN_TEST_MODE=isolated.
 * - In non-production (development), requests must present 'x-calvin-test-mode: isolated' header.
 */
export function isTestMode(request?: Request): boolean {
  // If explicitly activated at process level (e.g., automated test server runner)
  if (process.env.CALVIN_TEST_MODE === "isolated") {
    return true;
  }

  // Production requests MUST NEVER activate test mode via external HTTP headers
  if (process.env.NODE_ENV === "production") {
    return false;
  }

  // In non-production (development), allow explicit test runner header
  if (request) {
    const headerVal = request.headers.get("x-calvin-test-mode");
    if (headerVal === "isolated") {
      return true;
    }
  }

  return false;
}

export const TEST_STORAGE_DIR = path.join(os.tmpdir(), "calvin-isolated-test-storage");
export const TEST_ORDERS_DIR = path.join(os.tmpdir(), "calvin-isolated-test-orders");

/**
 * Safely writes a file to the isolated local test storage fixture.
 */
export function writeTestStorageFile(storagePath: string, buffer: Buffer | Uint8Array): void {
  const cleanPath = storagePath.replace(/^\/+/, "");
  const target = path.join(TEST_STORAGE_DIR, cleanPath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, buffer);
}

/**
 * Safely reads a file from the isolated local test storage fixture.
 */
export function readTestStorageFile(storagePath: string): Buffer | null {
  const cleanPath = storagePath.replace(/^\/+/, "");
  const target = path.join(TEST_STORAGE_DIR, cleanPath);
  if (fs.existsSync(target)) {
    return fs.readFileSync(target);
  }
  return null;
}

/**
 * Safely saves a simulated order to the local isolated test fixture directory.
 */
export function saveSimulatedTestOrder(order: Record<string, unknown>): void {
  fs.mkdirSync(TEST_ORDERS_DIR, { recursive: true });
  const orderId = String(order.id || order.orderId);
  const target = path.join(TEST_ORDERS_DIR, `${orderId}.json`);
  fs.writeFileSync(target, JSON.stringify(order, null, 2), "utf-8");
}

/**
 * Safely loads a simulated order from the local isolated test fixture directory.
 */
export function loadSimulatedTestOrder(orderId: string): Record<string, unknown> | null {
  const target = path.join(TEST_ORDERS_DIR, `${orderId}.json`);
  if (fs.existsSync(target)) {
    try {
      return JSON.parse(fs.readFileSync(target, "utf-8"));
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Safely lists all simulated orders from the local isolated test fixture directory.
 */
export function listSimulatedTestOrders(): Record<string, unknown>[] {
  if (!fs.existsSync(TEST_ORDERS_DIR)) return [];
  try {
    const files = fs.readdirSync(TEST_ORDERS_DIR).filter((f) => f.endsWith(".json"));
    return files
      .map((f) => {
        try {
          return JSON.parse(fs.readFileSync(path.join(TEST_ORDERS_DIR, f), "utf-8"));
        } catch {
          return null;
        }
      })
      .filter(Boolean) as Record<string, unknown>[];
  } catch {
    return [];
  }
}

/**
 * Clean up test fixtures.
 */
export function clearTestFixtures(): void {
  try {
    if (fs.existsSync(TEST_STORAGE_DIR)) {
      fs.rmSync(TEST_STORAGE_DIR, { recursive: true, force: true });
    }
    if (fs.existsSync(TEST_ORDERS_DIR)) {
      fs.rmSync(TEST_ORDERS_DIR, { recursive: true, force: true });
    }
  } catch {
    // Ignore cleanup errors
  }
}
