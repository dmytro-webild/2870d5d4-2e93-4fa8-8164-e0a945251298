import { Fragment, type ReactNode } from "react";

const BRAND_REGEX = /(\$upplyYourDemand)/g;
const WORDMARK_TOKEN_REGEX = /(\$upply|Demand)/gi;
const WORDMARK_TEST_REGEX = /\$upply|Demand/i;

type BrandTextProps = {
  text: string;
  wordmark?: boolean;
};

const renderAccentedSegment = (segment: string): ReactNode => {
  const accentIndices: Array<{ idx: number; className: string }> = [];
  const dollarIdx = segment.indexOf("$");
  const demandIdx = segment.search(/demand/i);

  if (dollarIdx !== -1) {
    accentIndices.push({ idx: dollarIdx, className: "text-primary" });
  }
  if (demandIdx !== -1) {
    accentIndices.push({ idx: demandIdx, className: "text-secondary" });
  }
  accentIndices.sort((a, b) => a.idx - b.idx);

  const parts: ReactNode[] = [];
  let cursor = 0;

  for (const { idx, className } of accentIndices) {
    if (idx > cursor) {
      parts.push(
        <span key={`w-${cursor}`} className="text-foreground">
          {segment.slice(cursor, idx)}
        </span>,
      );
    }
    parts.push(
      <span key={`a-${idx}`} className={className}>
        {segment[idx]}
      </span>,
    );
    cursor = idx + 1;
  }

  if (cursor < segment.length) {
    parts.push(
      <span key={`w-${cursor}`} className="text-foreground">
        {segment.slice(cursor)}
      </span>,
    );
  }

  return parts;
};

export default function BrandText({ text, wordmark = false }: BrandTextProps) {
  if (wordmark) {
    if (!WORDMARK_TEST_REGEX.test(text)) {
      return <span className="text-foreground">{text}</span>;
    }
    const chunks = text.split(WORDMARK_TOKEN_REGEX);
    return (
      <>
        {chunks.map((chunk, i) => {
          if (!chunk) return null;
          const isBrandToken = /^\$upply$/i.test(chunk) || /^demand$/i.test(chunk);
          return (
            <Fragment key={`${i}-${chunk}`}>
              {isBrandToken ? (
                renderAccentedSegment(chunk)
              ) : (
                <span className="text-foreground">{chunk}</span>
              )}
            </Fragment>
          );
        })}
      </>
    );
  }

  if (!text.includes("$upplyYourDemand")) {
    return <>{text}</>;
  }

  const chunks = text.split(BRAND_REGEX);
  return (
    <>
      {chunks.map((chunk, i) => (
        <Fragment key={`${i}-${chunk}`}>
          {chunk === "$upplyYourDemand" ? renderAccentedSegment(chunk) : chunk}
        </Fragment>
      ))}
    </>
  );
}
