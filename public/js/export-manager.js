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
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: {
                    scale: 2,
                    useCORS: true,
                    allowTaint: true,
                    backgroundColor: '#FFFFFF',
                    width: 1200,
                    windowWidth: 1200
                },
                jsPDF: {
                    unit: 'mm',
                    format: [297, 167.0625], // exactly 16:9 aspect ratio (297 width)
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
            
            // Force fixed dimensions for high quality capture
            slides.forEach((slideEl, index) => {
                originalStyles.push({
                    width: slideEl.style.width,
                    height: slideEl.style.height,
                    aspectRatio: slideEl.style.aspectRatio,
                    boxShadow: slideEl.style.boxShadow,
                    border: slideEl.style.border,
                    borderRadius: slideEl.style.borderRadius
                });
                
                slideEl.style.width = '1200px';
                slideEl.style.height = '675px';
                slideEl.style.aspectRatio = '16/9';
                slideEl.style.boxShadow = 'none';
                slideEl.style.border = 'none';
                slideEl.style.borderRadius = '0';
            });

            await html2pdf().set(options).from(presentation).save();
            
            // Restore styles
            slides.forEach((slideEl, index) => {
                const orig = originalStyles[index];
                slideEl.style.width = orig.width;
                slideEl.style.height = orig.height;
                slideEl.style.aspectRatio = orig.aspectRatio;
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
                
                // Ensure proper dimension for high quality capture
                const originalWidth = slideEl.style.width;
                const originalHeight = slideEl.style.height;
                const originalAspectRatio = slideEl.style.aspectRatio;
                
                slideEl.style.width = '1920px';
                slideEl.style.height = '1080px';
                slideEl.style.aspectRatio = '16/9';
                
                // Capture the slide to canvas
                const canvas = await html2canvas(slideEl, {
                    scale: 2,
                    useCORS: true,
                    allowTaint: true,
                    backgroundColor: '#FFFFFF',
                    width: 1920,
                    height: 1080
                });

                // Restore styles
                slideEl.style.width = originalWidth;
                slideEl.style.height = originalHeight;
                slideEl.style.aspectRatio = originalAspectRatio;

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
