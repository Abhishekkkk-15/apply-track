// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { extractJobFromDocument } from "../content/extractor";
import { detectSourcePlatform } from "../lib/normalizer";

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

  it("detects new recruitment platforms and rejects non-job subdomains", () => {
    expect(detectSourcePlatform("https://www.workatastartup.com/jobs/123")).toBe("ycombinator");
    expect(detectSourcePlatform("https://www.ycombinator.com/jobs/456")).toBe("ycombinator");
    expect(detectSourcePlatform("https://news.ycombinator.com/item?id=1")).toBeNull();
    expect(detectSourcePlatform("https://jobs.ashbyhq.com/acme/123")).toBe("ashby");
    expect(detectSourcePlatform("https://jobs.smartrecruiters.com/Acme/123")).toBe("smartrecruiters");
    expect(detectSourcePlatform("https://ats.rippling.com/acme/jobs/123")).toBe("rippling");
    expect(detectSourcePlatform("https://acme.bamboohr.com/careers/12")).toBe("bamboohr");
    expect(detectSourcePlatform("https://careers-acme.icims.com/jobs/12/job")).toBe("icims");
  });

  it("extracts job data from Y Combinator, Ashby, Workday, SmartRecruiters, Rippling, Lever, Wellfound, and LinkedIn", () => {
    document.head.innerHTML = `<title>Founding Engineer at Linear | Work at a Startup</title>`;
    document.body.innerHTML = `
      <main>
        <div class="company-name">Linear</div>
        <h1>Founding Engineer</h1>
        <div class="location">San Francisco, CA</div>
        <div class="job-description">Build high-craft product engineering tools.</div>
      </main>
    `;
    const yc = extractJobFromDocument(document, "https://www.workatastartup.com/jobs/42");
    expect(yc.sourcePlatform).toBe("ycombinator");
    expect(yc.title).toBe("Founding Engineer");
    expect(yc.companyName).toBe("Linear");

    document.head.innerHTML = `<title>Backend Engineer | Ashby</title>`;
    document.body.innerHTML = `
      <main>
        <h1 class="ashby-job-posting-heading">Backend Engineer</h1>
        <div class="ashby-job-posting-location">Remote</div>
        <div class="ashby-job-posting-description">Scale distributed ingestion.</div>
      </main>
    `;
    const ashby = extractJobFromDocument(document, "https://jobs.ashbyhq.com/vercel/123");
    expect(ashby.sourcePlatform).toBe("ashby");
    expect(ashby.title).toBe("Backend Engineer");
    expect(ashby.location).toBe("Remote");

    document.head.innerHTML = "";
    document.body.innerHTML = `
      <h2 data-automation-id="jobPostingHeader">Staff SRE</h2>
      <div data-automation-id="locations">Seattle, WA</div>
      <div data-automation-id="jobPostingDescription">Own Kubernetes reliability.</div>
    `;
    const wd = extractJobFromDocument(document, "https://acme.wd5.myworkdayjobs.com/en-US/jobs/1");
    expect(wd.sourcePlatform).toBe("workday");
    expect(wd.title).toBe("Staff SRE");
    expect(wd.location).toBe("Seattle, WA");

    document.head.innerHTML = "";
    document.body.innerHTML = `
      <h1 class="job-title">Data Engineer</h1>
      <div class="company-name">Stripe</div>
      <div data-test="job-location">Dublin</div>
      <div data-test="job-description">Build Spark pipelines.</div>
    `;
    const sr = extractJobFromDocument(document, "https://jobs.smartrecruiters.com/Stripe/1");
    expect(sr.sourcePlatform).toBe("smartrecruiters");
    expect(sr.companyName).toBe("Stripe");

    document.head.innerHTML = `<title>Product Engineer - Rippling</title>`;
    document.body.innerHTML = `
      <div data-testid="company-name">Rippling</div>
      <h1 data-testid="job-title">Product Engineer</h1>
      <div data-testid="job-location">NYC</div>
      <div data-testid="job-description">Ship HR &amp; IT workflows.</div>
    `;
    const rip = extractJobFromDocument(document, "https://ats.rippling.com/rippling/jobs/1");
    expect(rip.sourcePlatform).toBe("rippling");
    expect(rip.title).toBe("Product Engineer");

    document.head.innerHTML = `<title>Frontend Engineer - Lever</title>`;
    document.body.innerHTML = `
      <div class="posting-headline"><h2>Frontend Engineer</h2></div>
      <div class="posting-categories"><span class="location">Austin, TX</span></div>
      <div data-qa="job-description">Build React UIs.</div>
    `;
    const lev = extractJobFromDocument(document, "https://jobs.lever.co/acme/1");
    expect(lev.sourcePlatform).toBe("lever");
    expect(lev.title).toBe("Frontend Engineer");
    expect(lev.location).toBe("Austin, TX");

    document.head.innerHTML = "";
    document.body.innerHTML = `
      <h1 data-test="JobTitle">AI Engineer</h1>
      <div data-test="StartupName">Perplexity</div>
      <div data-test="Location">SF</div>
      <div data-test="JobDescription">Build search agents.</div>
    `;
    const wf = extractJobFromDocument(document, "https://wellfound.com/jobs/1");
    expect(wf.sourcePlatform).toBe("wellfound");
    expect(wf.companyName).toBe("Perplexity");

    document.head.innerHTML = "";
    document.body.innerHTML = `
      <div class="job-details-jobs-unified-top-card__job-title"><h1>ML Engineer</h1></div>
      <div class="job-details-jobs-unified-top-card__company-name"><a>OpenAI</a></div>
      <div id="job-details">Train frontier models.</div>
    `;
    const li = extractJobFromDocument(document, "https://www.linkedin.com/jobs/view/123");
    expect(li.sourcePlatform).toBe("linkedin");
    expect(li.title).toBe("ML Engineer");
    expect(li.companyName).toBe("OpenAI");
  });
});
