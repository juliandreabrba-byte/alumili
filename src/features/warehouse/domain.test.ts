import { describe, it, expect } from "vitest";
import { calculateBalance, stockStatus, unitTotals, type Material } from "./domain";
describe("Regras do almoxarifado", () => {
  it("uma entrada aumenta o saldo", () =>
    expect(calculateBalance(10, 5, "entrada", "m", "m")).toBe(15));
  it("uma saída diminui o saldo", () =>
    expect(calculateBalance(10, 4, "saida", "barra", "barra")).toBe(6));
  it("não permite estoque negativo", () =>
    expect(() => calculateBalance(2, 3, "saida", "un", "un")).toThrow("Estoque insuficiente"));
  it("não mistura unidades incompatíveis", () =>
    expect(() => calculateBalance(2, 1, "entrada", "m", "barra")).toThrow("Unidade incompatível"));
  it("ajuste usa contagem física e exige justificativa", () => {
    expect(calculateBalance(10, 8, "ajuste", "un", "un", "Contagem física")).toBe(8);
    expect(() => calculateBalance(10, 8, "ajuste", "un", "un")).toThrow("justificativa");
  });
  it("estoque no mínimo gera alerta", () => expect(stockStatus(10, 10)).toBe("baixo"));
  it("saldo zero é classificado como zerado", () => expect(stockStatus(0, 10)).toBe("zerado"));
  it("totais mantêm as unidades separadas", () => {
    const materials = [
      { unit: "m", quantity: 3 },
      { unit: "barra", quantity: 4 },
      { unit: "m", quantity: 2 },
    ] as Material[];
    expect(unitTotals(materials)).toEqual({ m: 5, barra: 4 });
  });
});
