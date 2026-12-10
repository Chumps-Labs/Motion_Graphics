# Candidate lists (Phase 1 discovery)

One JSON file per discovery bucket, written by the discovery subagents. The lead dedupes them, picks the
corpus (≥60 videos plus a control group), and pulls YouTube and X metrics uniformly by script.

```json
{
  "bucket": "<bucket-name>",
  "generated": "YYYY-MM-DD",
  "agent": "haiku subagent",
  "candidates": [
    {
      "id": "company-product-or-event-year",
      "title": "Official video title",
      "company": "Company",
      "product": "Product or event",
      "category": "saas | consumer-app | dev-tool | ai-product | hardware | dtc",
      "format": "launch-film | keynote-segment | feature-announcement | changelog | ph-launch | social-post | hero-loop | app-store-preview | teaser | brand-film",
      "release_date": "YYYY-MM-DD",
      "date_source": "URL that shows the date",
      "urls": [
        { "platform": "youtube | x | vimeo | linkedin | producthunt | website | appstore | tiktok | instagram",
          "url": "https://...", "kind": "video | post | page", "official": true }
      ],
      "section": "start-end in seconds, only for keynote segments",
      "why_notable": "one line: why this is a hyped (or control) launch video",
      "metrics": [
        { "metric": "ph_rank_day", "value": 1, "platform": "producthunt",
          "source": "https://...", "retrieved": "YYYY-MM-DD", "method": "page | reported | estimate",
          "note": "" }
      ],
      "control_candidate": false,
      "confidence": "high | medium | low"
    }
  ]
}
```

Metric names follow `../../corpus.schema.json` (`views`, `likes`, `reposts`, `ph_rank_day`, `ph_upvotes`,
`press_mentions`, `first_24h_views`, `signups`, `waitlist`, …).
