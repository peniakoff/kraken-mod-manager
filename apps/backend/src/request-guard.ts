import { apiErrorSchema } from "@kraken/contracts";
import type express from "express";

export type RequestGuardFailure = "FORBIDDEN_HOST" | "FORBIDDEN_ORIGIN";

export interface GuardedRequest {
  method: string;
  host: string | undefined;
  origin: string | undefined;
  secFetchSite: string | undefined;
}

// The port is not checked: DNS rebinding needs a foreign hostname, and the
// Vite dev server proxies with its own port in the Host header.
const loopbackHostPattern = /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?$/i;
const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);
const trustedFetchSites = new Set(["same-origin", "none"]);

/**
 * Decides whether a request may reach the local API.
 *
 * Binding to 127.0.0.1 keeps other machines out, but not web pages open in the
 * user's browser: a rebound hostname makes a foreign page same-origin with the
 * API, and a cross-site form can still send a POST. Every request must
 * therefore name a loopback host, and state-changing requests must come from
 * the same origin. Requests without browser headers (curl, scripts) pass,
 * because browsers always send Origin or Sec-Fetch-Site on cross-origin writes.
 */
export function checkLocalRequest(request: GuardedRequest): RequestGuardFailure | undefined {
  const host = request.host === undefined ? undefined : normalizeLoopbackHost(request.host);
  if (host === undefined) {
    return "FORBIDDEN_HOST";
  }
  if (safeMethods.has(request.method.toUpperCase())) {
    return undefined;
  }
  if (request.secFetchSite !== undefined && !trustedFetchSites.has(request.secFetchSite.toLowerCase())) {
    return "FORBIDDEN_ORIGIN";
  }
  if (request.origin !== undefined && originHost(request.origin) !== host) {
    return "FORBIDDEN_ORIGIN";
  }
  return undefined;
}

export function localRequestGuard(): express.RequestHandler {
  return (request, response, next) => {
    const failure = checkLocalRequest({
      method: request.method,
      host: request.headers.host,
      origin: request.headers.origin,
      secFetchSite: singleHeader(request.headers["sec-fetch-site"]),
    });
    if (failure === undefined) {
      next();
      return;
    }
    const message =
      failure === "FORBIDDEN_HOST"
        ? "Kraken Mod Manager only answers requests addressed to 127.0.0.1 or localhost."
        : "Kraken Mod Manager only accepts changes from its own page.";
    response.status(403).json(apiErrorSchema.parse({ code: failure, message }));
  };
}

function normalizeLoopbackHost(host: string): string | undefined {
  // canParse also rejects ports above 65535, which the pattern lets through.
  if (!loopbackHostPattern.test(host) || !URL.canParse(`http://${host}`)) {
    return undefined;
  }
  // URL drops the default port and lower-cases, matching how Origin is parsed.
  return new URL(`http://${host}`).host;
}

function originHost(origin: string): string | undefined {
  if (!URL.canParse(origin)) {
    return undefined;
  }
  const url = new URL(origin);
  return url.protocol === "http:" ? url.host : undefined;
}

function singleHeader(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value.join(",") : value;
}
