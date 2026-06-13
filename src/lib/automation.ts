import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium, type Locator, type Page } from "playwright";
import { customerValue } from "@/lib/master-fields";
import { getPrisma } from "@/lib/prisma";
import { resolveTargetUrl } from "@/lib/url";
import type { ExtractedField } from "@/lib/ai-mapping";

function attr(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

async function fillLocator(locator: Locator, value: string) {
  const tagName = await locator.evaluate((node) => node.tagName.toLowerCase());
  const type = await locator.evaluate((node) => node.getAttribute("type")?.toLowerCase() ?? "");

  if (tagName === "select") {
    await locator.selectOption({ label: value }).catch(async () => {
      await locator.selectOption({ value });
    });
    return;
  }

  if (type === "number") {
    await locator.fill(value.replace(/[^0-9.]/g, ""));
    return;
  }

  await locator.fill(value);
}

async function findField(page: Page, targetField: string, targetLabel?: string | null) {
  const candidates = [
    `[name="${attr(targetField)}"]`,
    `#${targetField.replace(/[^a-zA-Z0-9_-]/g, "\\$&")}`,
    `[data-field="${attr(targetField)}"]`,
    `[placeholder="${attr(targetField)}"]`,
  ];

  for (const selector of candidates) {
    const locator = page.locator(selector).first();
    if ((await locator.count()) > 0) {
      return locator;
    }
  }

  if (targetLabel) {
    const byLabel = page.getByLabel(targetLabel, { exact: false }).first();
    if ((await byLabel.count()) > 0) {
      return byLabel;
    }
  }

  return null;
}

export async function extractInputFields(targetUrl: string) {
  const browser = await chromium.launch({ headless: true });

  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
    await page.goto(targetUrl, { waitUntil: "domcontentloaded", timeout: 20_000 });

    const fields = await page.locator("input, select, textarea").evaluateAll((nodes) => {
      const cleanLabelText = (label: Element | null) => {
        if (!label) {
          return "";
        }

        const explicitText = label.querySelector("span")?.textContent?.trim();
        if (explicitText) {
          return explicitText;
        }

        const clone = label.cloneNode(true) as Element;
        clone.querySelectorAll("input, select, textarea, option, button").forEach((child) => child.remove());
        return clone.textContent?.trim().replace(/\s+/g, " ") ?? "";
      };

      return nodes
        .filter((node) => {
          const input = node as HTMLInputElement;
          return input.type !== "hidden" && !input.disabled;
        })
        .map((node) => {
          const element = node as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
          const id = element.id ?? "";
          const namedLabel = id ? cleanLabelText(document.querySelector(`label[for="${CSS.escape(id)}"]`)) : "";
          const wrappedLabel = cleanLabelText(element.closest("label"));
          const aria = element.getAttribute("aria-label") ?? "";

          return {
            name: element.getAttribute("name") ?? "",
            id,
            type: element.getAttribute("type") ?? element.tagName.toLowerCase(),
            label: namedLabel || wrappedLabel || aria,
            placeholder: element.getAttribute("placeholder") ?? "",
          };
        });
    });

    return fields as ExtractedField[];
  } finally {
    await browser.close();
  }
}

export async function runAutomation({
  customerProfileId,
  targetFormId,
  baseUrl,
  submit,
}: {
  customerProfileId: string;
  targetFormId: string;
  baseUrl: string;
  submit: boolean;
}) {
  const prisma = getPrisma();
  const run = await prisma.automationRun.create({
    data: {
      customerProfileId,
      targetFormId,
      status: "RUNNING",
      logs: [{ message: "Automation run started", at: new Date().toISOString() }],
    },
  });

  const startedAt = Date.now();
  const logs: { message: string; at: string }[] = [];
  const log = (message: string) => logs.push({ message, at: new Date().toISOString() });

  const browser = await chromium.launch({ headless: true });

  try {
    const [customer, form] = await Promise.all([
      prisma.customerProfile.findUniqueOrThrow({ where: { id: customerProfileId } }),
      prisma.targetForm.findUniqueOrThrow({
        where: { id: targetFormId },
        include: { fieldMappings: { where: { approved: true }, orderBy: { masterField: "asc" } } },
      }),
    ]);

    const targetUrl = resolveTargetUrl(form.url, baseUrl);
    const page = await browser.newPage({ viewport: { width: 1440, height: 980 } });

    log(`Opened ${targetUrl}`);
    await page.goto(targetUrl, { waitUntil: "domcontentloaded", timeout: 20_000 });

    let fieldsFilled = 0;

    for (const mapping of form.fieldMappings) {
      const value = customerValue(customer, mapping.masterField);
      const locator = await findField(page, mapping.targetField, mapping.targetLabel);

      if (!locator) {
        log(`Skipped ${mapping.masterField}: could not find ${mapping.targetField}`);
        continue;
      }

      await fillLocator(locator, value);
      fieldsFilled += 1;
      log(`Filled ${mapping.targetField} from ${mapping.masterField}`);
    }

    if (submit && form.submitMode !== "STOP_BEFORE_SUBMIT") {
      const submitButton = page.locator('button[type="submit"], input[type="submit"]').first();
      if ((await submitButton.count()) > 0) {
        await submitButton.click();
        log("Submitted form");
      }
    } else {
      log("Stopped before submission for demo safety");
    }

    const screenshotsDir = path.join(process.cwd(), "public", "screenshots");
    await mkdir(screenshotsDir, { recursive: true });
    const screenshotFile = `run-${run.id}.png`;
    const screenshotPath = path.join(screenshotsDir, screenshotFile);
    await page.screenshot({ path: screenshotPath, fullPage: true });
    log(`Captured screenshot ${screenshotFile}`);

    const durationMs = Date.now() - startedAt;
    const timeSavedSeconds = fieldsFilled * 12;

    return prisma.automationRun.update({
      where: { id: run.id },
      data: {
        status: "SUCCESS",
        fieldsFilled,
        fieldsTotal: form.fieldMappings.length,
        formsCompleted: submit && form.submitMode !== "STOP_BEFORE_SUBMIT" ? 1 : 0,
        timeSavedSeconds,
        durationMs,
        screenshotPath: `/screenshots/${screenshotFile}`,
        logs,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown automation error";
    log(`Failed: ${message}`);

    return prisma.automationRun.update({
      where: { id: run.id },
      data: {
        status: "FAILED",
        durationMs: Date.now() - startedAt,
        error: message,
        logs,
      },
    });
  } finally {
    await browser.close();
  }
}
