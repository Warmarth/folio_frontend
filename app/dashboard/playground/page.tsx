import PlaygroundEditor from "../../components/playgroundeditor";
import PlaygroundGate from "@/app/components/PlaygroundGate";
import { PageHeader } from "@/app/components/ui";

export default function PlaygroundPage() {
  return (
    <>
      <PageHeader title="Playground">
        Write and run code freely. Nothing here is graded.
      </PageHeader>
      <PlaygroundGate>
        <PlaygroundEditor />
      </PlaygroundGate>
    </>
  );
}
