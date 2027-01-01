import CreateExerciseForm from "../../components/CreateExerciseForm";

export default async function CreateExercisePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { kind } = await searchParams;
  // A new key, so that following a link to another kind starts a new form.
  return kind === "sql" ? (
    <CreateExerciseForm key="sql" startCategory="database" />
  ) : (
    <CreateExerciseForm key="any" />
  );
}
