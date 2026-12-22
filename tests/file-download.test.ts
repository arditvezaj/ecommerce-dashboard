import { describe, expect, it } from "vitest";
import { filenameFromContentDisposition } from "@/services/api-client";

describe("download file names", () => {
  it("reads the server's file name from Content-Disposition", () => {
    expect(filenameFromContentDisposition('attachment; filename="invoice-INV-000042.pdf"')).toBe(
      "invoice-INV-000042.pdf",
    );
    expect(filenameFromContentDisposition("attachment; filename=invoice-INV-7.pdf")).toBe("invoice-INV-7.pdf");
  });

  it("prefers the encoded filename* parameter", () => {
    expect(
      filenameFromContentDisposition(
        "attachment; filename=\"fature.pdf\"; filename*=UTF-8''fatur%C3%AB-INV-000042.pdf",
      ),
    ).toBe("faturë-INV-000042.pdf");
  });

  it("returns null without a usable header (CORS hid it, or none was sent)", () => {
    expect(filenameFromContentDisposition(null)).toBeNull();
    expect(filenameFromContentDisposition("attachment")).toBeNull();
  });
});
