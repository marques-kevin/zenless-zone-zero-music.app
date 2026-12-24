import React from "react";
import { FormattedMessage } from "@/components/formatted-message/formatted-message";
import { MAX_OFFSET_MS } from "./use-offset";

export const OffsetSetting: React.FC<{
  offset_ms: number;
  onChange: (value: number) => void;
}> = (props) => (
  <label className="flex w-full max-w-sm flex-col gap-2 text-sm">
    <span className="flex justify-between font-semibold">
      <FormattedMessage id="rhythm-rave/offset" />
      <span dir="auto" className="tabular-nums">
        <FormattedMessage
          id="rhythm-rave/offset-value"
          values={{ offset: <bdi key="offset">{props.offset_ms}</bdi> }}
        />
      </span>
    </span>
    <input
      type="range"
      min={-MAX_OFFSET_MS}
      max={MAX_OFFSET_MS}
      step={10}
      value={props.offset_ms}
      onChange={(event) => props.onChange(Number(event.target.value))}
      className="w-full accent-orange-500"
    />
    <span dir="auto" className="text-xs text-zinc-400">
      <FormattedMessage id="rhythm-rave/offset-help" />
    </span>
  </label>
);
