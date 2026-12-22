"use client";

import { Input, type InputProps } from "@/components/ui/input";

/** Free text, because stores name their own classes; the usual ones are suggested. */
export function TaxClassInput(props: InputProps) {
  const listId = `${props.id}-options`;

  return (
    <>
      <Input {...props} list={listId} />
      <datalist id={listId}>
        <option value="standard" />
        <option value="reduced" />
        <option value="zero" />
      </datalist>
    </>
  );
}
