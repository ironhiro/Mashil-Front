// Vitest 공통 준비
// Testing Library 의 DOM 단언(toBeInTheDocument 등)
import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// 전역 함수(globals) 없이 쓰므로 Testing Library 가 테스트마다 그린 것을 스스로 치우지 못한다: 여기서 치운다
afterEach(() => cleanup());
