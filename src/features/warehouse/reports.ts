export async function exportExcel(rows: Record<string, string | number>[], title: string) {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Relatório");
  XLSX.writeFile(wb, `ALUMILI-${title}.xlsx`);
}
export async function exportPDF(rows: Record<string, string | number>[], title: string) {
  const { jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");
  const doc = new jsPDF({ orientation: "landscape" });
  doc.setFontSize(18);
  doc.text(`ALUMILI | ${title}`, 14, 18);
  doc.setFontSize(10);
  doc.text(`Emitido em ${new Date().toLocaleString("pt-BR")}`, 14, 26);
  const first = rows[0];
  if (first) {
    autoTable(doc, {
      startY: 33,
      head: [Object.keys(first)],
      body: rows.map((r) => Object.values(r)),
    });
  } else doc.text("Nenhum registro no período.", 14, 40);
  doc.save(`ALUMILI-${title}.pdf`);
}
