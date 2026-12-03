// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { extractJobFromDocument } from "../content/extractor";

describe("extractJobFromDocument", () => {
  it("extracts Schema.org JobPosting JSON-LD with high confidence", () => {
    document.body.innerHTML = `
      <script type="application/ld+json">
        {
          "@context": "https://schema.org",
          "@type": "JobPosting",
          "title": "Senior Backend Engineer",
          "description": "<p>Build distributed APIs in Python.</p>",
          "employmentType": "FULL_TIME",
          "jobLocationType": "TELECOMMUTE",
          "hiringOrganization": {
            "name": "Acme Technologies",
            "sameAs": "https://acme.example.com"
          },
          "baseSalary": {
            "currency": "USD",
            "value": { "minValue": 140000, "maxValue": 180000 }
          }
        }
      </script>
    `;

    const result = extractJobFromDocument(document, "https://boards.greenhouse.io/acme/jobs/123");
    expect(result.title).toBe("Senior Backend Engineer");
    expect(result.companyName).toBe("Acme Technologies");
    expect(result.companyWebsite).toBe("https://acme.example.com");
    expect(result.workplaceType).toBe("remote");
    expect(result.salaryMin).toBe(140000);
    expect(result.salaryMax).toBe(180000);
    expect(result.salaryCurrency).toBe("USD");
    expect(result.sourcePlatform).toBe("greenhouse");
    expect(result.confidence).toBeGreaterThanOrEqual(0.9);
  });

  it("falls back to metadata when JSON-LD is absent", () => {
    document.head.innerHTML = `
      <meta property="og:title" content="Staff Python Engineer" />
      <meta property="og:site_name" content="Example Corp" />
      <meta name="description" content="Lead backend platform architecture." />
    `;
    document.body.innerHTML = "";

    const result = extractJobFromDocument(document, "https://example.com/careers/456");
    expect(result.title).toBe("Staff Python Engineer");
    expect(result.companyName).toBe("Example Corp");
    expect(result.description).toBe("Lead backend platform architecture.");
    expect(result.location).toBeNull();
  });

  it("keeps missing fields null rather than fabricating them", () => {
    document.head.innerHTML = "";
    document.title = "";
    document.body.innerHTML = `<h1>Founding Engineer</h1>`;

    const result = extractJobFromDocument(document, "https://startup.example.com/jobs");
    expect(result.title).toBe("Founding Engineer");
    expect(result.companyName).toBeNull();
    expect(result.location).toBeNull();
    expect(result.salaryMin).toBeNull();
  });

  it("extracts job data from modern my.greenhouse.io portal without JSON-LD", () => {
    document.head.innerHTML = `
      <title>Senior Platform Engineer at Acme Robotics | My Greenhouse</title>
      <meta property="og:site_name" content="My Greenhouse" />
    `;
    document.body.innerHTML = `
      <main>
        <div class="job__title"><h1>Senior Platform Engineer</h1></div>
        <div class="job__location">San Francisco, CA (Hybrid)</div>
        <div class="job__description">Build distributed robotics telemetry pipelines.</div>
      </main>
    `;

    const result = extractJobFromDocument(
      document,
      "https://my.greenhouse.io/view_job?job_id=987654",
    );
    expect(result.sourcePlatform).toBe("greenhouse");
    expect(result.title).toBe("Senior Platform Engineer");
    expect(result.companyName).toBe("Acme Robotics");
    expect(result.location).toBe("San Francisco, CA (Hybrid)");
    expect(result.description).toContain("robotics telemetry pipelines");
  });
});
