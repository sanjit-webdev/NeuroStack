import { mightContainUserMemory } from "./memory.classifier.js";
import { extractUserMemory } from "./userMemory.extractor.js";
import { upsertUserMemory } from "../alero.repository.js";

export async function handleUserMemory({
  user,
  userMessage,
}) {
  if (!mightContainUserMemory(userMessage.content)) return;

  const memories = await extractUserMemory(userMessage.content);
  if (!memories?.length) return;

  for (const memory of memories) {
    await upsertUserMemory({
      userId: user.id,
      ...memory,
    });
  }
}
