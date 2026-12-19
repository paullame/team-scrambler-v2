export type ExampleDatasetId = "office" | "got";

export const exampleDatasetOptions = [
  {
    id: "office",
    label: "Office basics",
    description: "20 people · simple balancing criteria",
    fileName: "example.csv",
  },
  {
    id: "got",
    label: "Game of Thrones",
    description: "21 characters · editable relationship presets",
    fileName: "got-characters.csv",
  },
] as const satisfies ReadonlyArray<{
  id: ExampleDatasetId;
  label: string;
  description: string;
  fileName: string;
}>;
