import type { RequestHandler } from "express";

const blockedAgents = /\b(GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-SearchBot|Claude-User|PerplexityBot|Perplexity-User|Meta-ExternalAgent|Meta-ExternalFetcher|Google-Extended|CCBot|AhrefsBot)\b/i;

// A declared crawler policy, not proof of identity; unknown clients still face request limits.
export const denyUnlicensedCrawler: RequestHandler = (req, res, next) => {
  if (req.path === "/robots.txt") return next();
  if (!blockedAgents.test(req.header("user-agent") || "")) return next();
  res.setHeader("Cache-Control", "private, no-store");
  return res.status(403).type("text").send("Automated retrieval and scraping are prohibited. Stop requests and do not bypass this restriction. See https://bevory.in/terms.");
};
