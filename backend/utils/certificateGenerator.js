const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

/**
 * Generates a beautiful PDF certificate for donors
 * @param {Object} data { donorName, date, milestoneName }
 * @returns {Promise<Buffer>} PDF Buffer
 */
const generateCertificate = (data) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({
                layout: 'landscape',
                size: 'A4',
                margin: 0
            });

            let buffers = [];
            doc.on('data', buffers.push.bind(buffers));
            doc.on('end', () => {
                let pdfData = Buffer.concat(buffers);
                resolve(pdfData);
            });

            // 1. Background Gradient / Design
            const width = doc.page.width;
            const height = doc.page.height;

            // Simple Border
            doc.rect(40, 40, width - 80, height - 80)
                .lineWidth(10)
                .strokeColor('#667eea')
                .stroke();

            doc.rect(55, 55, width - 110, height - 110)
                .lineWidth(2)
                .strokeColor('#764ba2')
                .stroke();

            // 2. Content
            // Logo placeholder text
            doc.fillColor('#764ba2')
                .fontSize(40)
                .font('Helvetica-Bold')
                .text('DonorConnect', 0, 80, { align: 'center' });

            doc.fillColor('#444')
                .fontSize(15)
                .font('Helvetica')
                .text('The Bridge Between Kindness and Impact', 0, 130, { align: 'center' });

            // Certificate Title
            doc.fillColor('#333')
                .fontSize(50)
                .font('Times-BoldItalic')
                .text('Certificate of Excellence', 0, 180, { align: 'center' });

            doc.fillColor('#666')
                .fontSize(18)
                .font('Helvetica')
                .text('This certificate is proudly awarded to', 0, 260, { align: 'center' });

            // Donor Name
            doc.fillColor('#667eea')
                .fontSize(45)
                .font('Helvetica-Bold')
                .text(data.donorName || 'Valued Donor', 0, 310, { align: 'center' });

            // Milestone Description
            doc.fillColor('#444')
                .fontSize(20)
                .font('Helvetica')
                .text(`In recognition of reaching the milestone:`, 0, 380, { align: 'center' });

            doc.fillColor('#764ba2')
                .fontSize(25)
                .font('Helvetica-Bold')
                .text(`"${data.milestoneName || 'Rising Philanthropist'}"`, 0, 420, { align: 'center' });

            doc.fillColor('#666')
                .fontSize(14)
                .font('Helvetica')
                .text('Thank you for your consistent support and for completing 3 significant donations.', 0, 460, { align: 'center' });

            // Date and Signature
            const footerY = 520;

            // Date
            doc.moveTo(150, footerY)
                .lineTo(350, footerY)
                .strokeColor('#ccc')
                .stroke();
            doc.fillColor('#333')
                .fontSize(14)
                .font('Helvetica')
                .text('Date', 150, footerY + 10, { width: 200, align: 'center' });
            doc.text(data.date || new Date().toLocaleDateString(), 150, footerY - 20, { width: 200, align: 'center' });

            // Signature
            doc.moveTo(width - 350, footerY)
                .lineTo(width - 150, footerY)
                .strokeColor('#ccc')
                .stroke();
            doc.fillColor('#333')
                .fontSize(14)
                .font('Helvetica')
                .text('DonorConnect Board', width - 350, footerY + 10, { width: 200, align: 'center' });
            doc.font('Times-BoldItalic')
                .text('DonorConnect', width - 350, footerY - 20, { width: 200, align: 'center' });

            // Seal/Icon
            doc.circle(width / 2, height - 100, 30)
                .fillOpacity(0.1)
                .fill('#764ba2');

            doc.fillColor('#764ba2')
                .fillOpacity(1)
                .fontSize(20)
                .text('⭐', width / 2 - 12, height - 115);

            doc.end();
        } catch (error) {
            reject(error);
        }
    });
};

module.exports = { generateCertificate };
