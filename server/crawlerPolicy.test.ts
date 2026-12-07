import type { NextFunction, Request, Response } from "express";
import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { denyUnlicensedCrawler } from "./crawlerPolicy.js";

it("denies declared extraction clients but keeps visitors, search and robots.txt accessible", () => {
  const response = { setHeader: vi.fn(), status: vi.fn().mockReturnThis(), type: vi.fn().mockReturnThis(), send: vi.fn() } as unknown as Response;
  const run = (agent: string, path = "/guide") => {
    const next = vi.fn();
    denyUnlicensedCrawler({ path, header: () => agent } as unknown as Request, response, next as NextFunction);
    return next;
  };
  const denied = readFileSync(new URL("../public/robots.txt", import.meta.url), "utf8")
    .split(/\r?\n/)
    .flatMap(line => line.startsWith("User-agent: ") && line !== "User-agent: *" ? [line.slice(12)] : []);
  expect(denied).toEqual(expect.arrayContaining(["GPTBot", "ClaudeBot", "CCBot"]));
  for (const agent of denied) {
    expect(run(`Mozilla/5.0 (compatible; ${agent}/1.0)`)).not.toHaveBeenCalled();
    expect(run(`${agent}/1.0`, "/robots.txt")).toHaveBeenCalledOnce();
  }
  expect(response.status).toHaveBeenCalledTimes(denied.length);
  expect(response.status).toHaveBeenCalledWith(403);
  for (const agent of ["Mozilla/5.0", "Googlebot/2.1", "bingbot/2.0", "Mediapartners-Google", "OAI-SearchBot/1.4", "ChatGPT-User/1.0", "Claude-SearchBot/1.0", "Claude-User/1.0", "PerplexityBot/1.0", "Perplexity-User/1.0"]) {
    expect(run(agent)).toHaveBeenCalledOnce();
  }
});
