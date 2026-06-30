/**
 * Export Manager Module
 * Handles exporting the Gantt presentation to PDF
 */
const ExportManager = {
    /**
     * Export the presentation slides to a PDF file
     * @param {string} filename - The filename for the PDF
     */
    async exportToPDF(filename = 'cronograma.pdf') {
        const presentation = document.getElementById('ganttPresentation');
        if (!presentation) {
            throw new Error('Elemento de apresentação não encontrado.');
        }

        App.showToast('Gerando PDF... Aguarde.', 'info');

        try {
            const options = {
                margin: 0,
                filename: filename,
                image: { type: 'jpeg', quality: 1.0 },
                html2canvas: {
                    scale: 3,
                    useCORS: true,
                    allowTaint: true,
                    backgroundColor: '#FFFFFF'
                },
                jsPDF: {
                    unit: 'in',
                    format: [16, 9], // 16:9 aspect ratio in inches
                    orientation: 'landscape'
                },
                pagebreak: {
                    mode: ['css', 'legacy'],
                    before: '.presentation-slide'
                }
            };

            const slides = presentation.querySelectorAll('.presentation-slide');
            
            // Store original styles
            const originalStyles = [];
            
            // Just remove borders for capture, keep natural dimensions
            slides.forEach((slideEl, index) => {
                originalStyles.push({
                    boxShadow: slideEl.style.boxShadow,
                    border: slideEl.style.border,
                    borderRadius: slideEl.style.borderRadius
                });
                
                slideEl.style.boxShadow = 'none';
                slideEl.style.border = 'none';
                slideEl.style.borderRadius = '0';
            });

            await html2pdf().set(options).from(presentation).save();
            
            // Restore styles
            slides.forEach((slideEl, index) => {
                const orig = originalStyles[index];
                slideEl.style.boxShadow = orig.boxShadow;
                slideEl.style.border = orig.border;
                slideEl.style.borderRadius = orig.borderRadius;
            });

            App.showToast('PDF baixado com sucesso!', 'success');
        } catch (error) {
            console.error('PDF export error:', error);
            App.showToast('Erro ao gerar PDF. Tente novamente.', 'error');
        }
    },

    /**
     * Export as PNG image
     */
    async exportToPNG(filename = 'cronograma.png') {
        const ganttSlide = document.getElementById('ganttSlide');
        if (!ganttSlide) return;

        try {
            App.showToast('Gerando imagem...', 'info');
            
            const canvas = await html2canvas(ganttSlide, {
                scale: 2,
                useCORS: true,
                allowTaint: true,
                backgroundColor: '#FFFFFF'
            });

            const link = document.createElement('a');
            link.download = filename;
            link.href = canvas.toDataURL('image/png');
            link.click();

            App.showToast('Imagem baixada com sucesso!', 'success');
        } catch (error) {
            console.error('PNG export error:', error);
            App.showToast('Erro ao gerar imagem.', 'error');
        }
    },

    /**
     * Export the presentation slides to a PowerPoint file (PPTX)
     * @param {string} filename - The filename for the PPTX
     * @param {Object} projectData - The data used to render the chart
     */
    async exportToPPTX(filename = 'cronograma.pptx', projectData) {
        if (typeof pptxgen === 'undefined') {
            App.showToast('Biblioteca PPTX não carregada. Tente recarregar a página.', 'error');
            return;
        }

        const presentation = document.getElementById('ganttPresentation');
        if (!presentation) {
            throw new Error('Elemento de apresentação não encontrado.');
        }

        App.showToast('Gerando PowerPoint... Aguarde.', 'info');

        try {
            // Convert slides to images via html2canvas and add to PPTX
            const pptx = new pptxgen();
            pptx.layout = 'LAYOUT_16x9';

            const slides = presentation.querySelectorAll('.presentation-slide');
            
            // We need to iterate over slides sequentially
            for (let i = 0; i < slides.length; i++) {
                const slideEl = slides[i];
                
                const originalBoxShadow = slideEl.style.boxShadow;
                const originalBorder = slideEl.style.border;
                const originalBorderRadius = slideEl.style.borderRadius;
                
                slideEl.style.boxShadow = 'none';
                slideEl.style.border = 'none';
                slideEl.style.borderRadius = '0';
                
                // Capture the slide to canvas exactly as it is naturally
                const canvas = await html2canvas(slideEl, {
                    scale: 3,
                    useCORS: true,
                    allowTaint: true,
                    backgroundColor: '#FFFFFF'
                });

                // Restore styles
                slideEl.style.boxShadow = originalBoxShadow;
                slideEl.style.border = originalBorder;
                slideEl.style.borderRadius = originalBorderRadius;

                const dataUrl = canvas.toDataURL('image/png');

                // Create pptx slide and add the image
                const slide = pptx.addSlide();
                slide.addImage({ data: dataUrl, x: 0, y: 0, w: '100%', h: '100%' });
            }

            await pptx.writeFile({ fileName: filename });
            App.showToast('PowerPoint baixado com sucesso!', 'success');
        } catch (error) {
            console.error('PPTX export error:', error);
            App.showToast('Erro ao gerar PowerPoint. Tente novamente.', 'error');
        }
    },

    /**
     * Generate a filename based on client name and date
     * @param {string} clientName 
     * @param {string} extension
     * @returns {string}
     */
    generateFilename(clientName, extension = 'pdf') {
        const safeName = (clientName || 'cliente')
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-|-$/g, '');
        
        const date = new Date().toISOString().split('T')[0];
        return `cronograma-${safeName}-${date}.${extension}`;
    }
};
