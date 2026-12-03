/**
 * quiz-checker.js
 * Modular, clean answer-checking engine for Interactive Calculus (KP-SKPB)
 * Integrates MathLive and CortexJS ComputeEngine
 */

import "//unpkg.com/mathlive?module";
import "//unpkg.com/@cortex-js/compute-engine";

function isExpressionMatch(ce, studentInput, studentVal, expected) {
  if (typeof expected === "string") {
    return studentVal.toLowerCase() === expected.trim().toLowerCase();
  }
  if (!expected) return false;

  const candidates = [];
  if (studentInput) candidates.push(studentInput);
  if (studentVal) {
    try {
      candidates.push(ce.parse(studentVal));
    } catch (_) {
      // ignore parse failure
    }
  }

  for (const expr of candidates) {
    try {
      if (typeof expected.isSame === "function" && expr.isSame(expected)) {
        return true;
      }
      if (typeof expected.isEqual === "function" && expr.isEqual(expected) === true) {
        return true;
      }
      if (expr.evaluate && expected.evaluate) {
        const evalStudent = expr.evaluate();
        const evalExpected = expected.evaluate();
        if (evalStudent.isSame(evalExpected)) {
          return true;
        }
        if (typeof evalExpected.isEqual === "function" && evalStudent.isEqual(evalExpected) === true) {
          return true;
        }
        // Only compare numerically if neither side contains free unknowns
        const sFree = expr.unknowns || [];
        const eFree = expected.unknowns || [];
        if (sFree.length === 0 && eFree.length === 0) {
          const sNum = Number(expr.N().valueOf());
          const eNum = Number(expected.N().valueOf());
          if (Number.isFinite(sNum) && Number.isFinite(eNum) && Math.abs(sNum - eNum) < 1e-5) {
            return true;
          }
        }
      }
    } catch (_) {
      // ignore comparison error
    }
  }
  return false;
}

export function setupQuiz(correctAnswers = [], customValidators = {}) {
  const ce = MathfieldElement.computeEngine;
  const answerButton = document.getElementById("submitAnswer");
  if (!answerButton) return;

  const answerElements = document.querySelectorAll(".answer");
  const loading = document.getElementById("loading");
  const feedback = document.querySelectorAll(".jawaban-latihan");

  const defaultBg = answerElements.length > 0 ? answerElements[0].style.backgroundColor : "";
  const defaultBorder = answerElements.length > 0 ? answerElements[0].style.borderColor : "";

  answerButton.addEventListener("click", () => {
    answerElements.forEach((el) => {
      el.style.backgroundColor = defaultBg;
      el.style.borderColor = defaultBorder;
    });

    document.querySelectorAll(".option").forEach((op) => {
      op.style.backgroundColor = "transparent";
      op.style.color = "inherit";
    });

    if (loading) loading.classList.remove("hidden");

    setTimeout(() => {
      if (loading) loading.classList.add("hidden");
      feedback.forEach((el) => el.classList.remove("hidden"));

      answerElements.forEach((answerElement, index) => {
        const expected = correctAnswers[index];
        const hasCustom = Boolean(customValidators && customValidators[index]);
        if (!hasCustom && (expected === undefined || expected === null)) return;

        const studentVal = (answerElement.value || "").trim();
        let isCorrect = false;

        if (!studentVal) {
          isCorrect = false;
        } else if (hasCustom) {
          try {
            isCorrect = Boolean(customValidators[index](answerElement, ce));
          } catch (_) {
            isCorrect = false;
          }
        } else if (Array.isArray(expected)) {
          isCorrect = expected.some((exp) =>
            isExpressionMatch(ce, answerElement.expression, studentVal, exp)
          );
        } else {
          isCorrect = isExpressionMatch(ce, answerElement.expression, studentVal, expected);
        }

        if (isCorrect) {
          answerElement.style.backgroundColor = "rgba(172, 255, 47, 0.4)";
          answerElement.style.borderColor = "#2ecc71";
        } else {
          answerElement.style.backgroundColor = "rgba(255, 192, 203, 0.4)";
          answerElement.style.borderColor = "#e74c3c";
        }
      });

      if (customValidators && customValidators.multipleChoice) {
        customValidators.multipleChoice();
      }
    }, 600);
  });
}
