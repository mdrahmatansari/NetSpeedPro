// Export speed test results to CSV, JSON, and clean white PDF

export const exportService = {
  exportToCsv(results, filename = 'netspeedpro-results.csv') {
    const list = Array.isArray(results) ? results : [results];
    if (list.length === 0) return;

    const headers = [
      'Date & Time',
      'Download (Mbps)',
      'Upload (Mbps)',
      'Ping (ms)',
      'Jitter (ms)',
      'Packet Loss (%)',
      'Stability (%)',
      'Rating',
      'ISP',
      'Server',
      'IP Address'
    ];

    const rows = list.map(item => [
      `"${String(item.formattedDate || item.timestamp || '').replace(/"/g, '""')}"`,
      item.download || 0,
      item.upload || 0,
      item.ping || 0,
      item.jitter || 0,
      `${item.packetLoss || 0}%`,
      `${item.stability || 100}%`,
      `"${String(item.stabilityRating || 'Good').replace(/"/g, '""')}"`,
      `"${String(item.isp || 'Broadband').replace(/"/g, '""')}"`,
      `"${String(item.server || 'Auto').replace(/"/g, '""')}"`,
      `"${String(item.ip || 'Hidden').replace(/"/g, '""')}"`
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },

  exportToJson(results, filename = 'netspeedpro-results.json') {
    const blob = new Blob([JSON.stringify(results, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },

  exportToPdf(result) {
    const jsPDF = window.jspdf?.jsPDF;
    if (!jsPDF) {
      alert('PDF export library is not loaded.');
      return;
    }

    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();

    // Clean White Document Header
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pageWidth, 297, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.setTextColor(13, 110, 253);
    doc.text('NETSPEEDPRO', 20, 22);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(108, 117, 125);
    doc.text('Internet Speed Test Report', 20, 29);

    const reportDate = result.formattedDate || new Date().toLocaleString();
    doc.setFontSize(9);
    doc.text(`Date: ${reportDate}`, pageWidth - 20, 22, { align: 'right' });
    doc.text(`Test ID: ${result.id || 'NSP-' + Date.now().toString(36).toUpperCase()}`, pageWidth - 20, 29, { align: 'right' });

    doc.setDrawColor(222, 226, 230);
    doc.setLineWidth(0.5);
    doc.line(20, 36, pageWidth - 20, 36);

    // Download & Upload Boxes
    const y = 46;
    doc.setFillColor(248, 249, 250);
    doc.setDrawColor(222, 226, 230);
    doc.roundedRect(20, y, 80, 36, 3, 3, 'FD');
    doc.roundedRect(110, y, 80, 36, 3, 3, 'FD');

    doc.setFontSize(10);
    doc.setTextColor(108, 117, 125);
    doc.text('DOWNLOAD SPEED', 28, y + 11);
    doc.text('UPLOAD SPEED', 118, y + 11);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(13, 110, 253);
    doc.text(`${result.download || 0} Mbps`, 28, y + 25);

    doc.setTextColor(25, 135, 84);
    doc.text(`${result.upload || 0} Mbps`, 118, y + 25);

    // Ping, Jitter, Stability Boxes
    const y2 = 90;
    const boxW = 52;
    [
      { x: 20, label: 'PING LATENCY', val: `${result.ping || 0} ms` },
      { x: 79, label: 'JITTER', val: `${result.jitter || 0} ms` },
      { x: 138, label: 'STABILITY', val: `${result.stabilityRating || 'Good'} (${result.stability || 100}%)` }
    ].forEach(item => {
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(222, 226, 230);
      doc.roundedRect(item.x, y2, boxW, 24, 2, 2, 'FD');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(108, 117, 125);
      doc.text(item.label, item.x + 5, y2 + 8);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(33, 37, 41);
      doc.text(item.val, item.x + 5, y2 + 18);
    });

    // Connection Details Table
    let tableY = 130;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(33, 37, 41);
    doc.text('Connection & Test Details', 20, tableY);

    tableY += 8;
    const totalMb = ((result.totalBytesDownloaded || 0) + (result.totalBytesUploaded || 0)) / (1024 * 1024);
    const details = [
      ['ISP / Provider', result.isp || 'Broadband'],
      ['IP Address', result.ip || 'N/A'],
      ['ASN', result.asn || 'N/A'],
      ['Test Server', result.server || 'Auto'],
      ['Min / Max Ping', `${result.minPing || result.ping || 0} ms / ${result.maxPing || result.ping || 0} ms`],
      ['Packet Loss', `${result.packetLoss || 0}%`],
      ['Bufferbloat Estimate', `${result.bufferbloat || 0} ms`],
      ['Data Transferred', `${totalMb > 0 ? totalMb.toFixed(1) + ' MB' : 'N/A'}`]
    ];

    details.forEach(([label, value], idx) => {
      const rowY = tableY + idx * 9;
      if (idx % 2 === 0) {
        doc.setFillColor(248, 249, 250);
        doc.rect(20, rowY - 6, pageWidth - 40, 9, 'F');
      }
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(73, 80, 87);
      doc.text(label, 24, rowY);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(33, 37, 41);
      doc.text(String(value), pageWidth - 24, rowY, { align: 'right' });
    });

    // Footer
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(108, 117, 125);
    doc.text('Generated by NETSPEEDPRO', pageWidth / 2, 282, { align: 'center' });

    doc.save(`netspeedpro-report-${Date.now()}.pdf`);
  }
};
