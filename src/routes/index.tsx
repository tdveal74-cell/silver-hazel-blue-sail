import { createFileRoute } from "@tanstack/react-router";
import { MazeGame } from "@/components/maze-game";

export const Route = createFileRoute("/")({ component: MazeGame });
