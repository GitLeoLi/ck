/**
 * HTML表单关键信息提取器
 * 从HTML字符串中提取搜索表单的关键信息
 */

class FormExtractor {
    constructor() {
        this.forms = [];
    }

    /**
     * 从HTML字符串中提取所有表单信息
     * @param {string} htmlContent - HTML内容
     * @returns {Array} 表单信息数组
     */
    extractForms(htmlContent) {
        if (!htmlContent) return [];
        
        // 使用DOM解析器解析HTML
        const parser = new DOMParser();
        const doc = parser.parseFromString(htmlContent, 'text/html');
        
        // 查找所有表单
        const formElements = doc.querySelectorAll('form');
        const extractedForms = [];
        
        formElements.forEach((form, index) => {
            const formInfo = this.extractFormInfo(form, index);
            if (formInfo) {
                extractedForms.push(formInfo);
            }
        });
        
        this.forms = extractedForms;
        return extractedForms;
    }

    /**
     * 提取单个表单的信息
     * @param {Element} formElement - 表单DOM元素
     * @param {number} index - 表单索引
     * @returns {Object} 表单信息对象
     */
    extractFormInfo(formElement, index) {
        if (!formElement) return null;
        
        // 获取表单的文本输入框
        const textInput = formElement.querySelector('input[type="text"], input:not([type])');
        
        const formInfo = {
            index: index + 1,
            action: this.getAttributeValue(formElement, 'action'),
            method: (this.getAttributeValue(formElement, 'method') || 'get').toLowerCase(),
            id: this.getAttributeValue(formElement, 'id'),
            name: this.getAttributeValue(formElement, 'name'),
            formClass: this.getAttributeValue(formElement, 'class'),
            autocomplete: this.getAttributeValue(formElement, 'autocomplete'),
            onsubmit: this.getAttributeValue(formElement, 'onsubmit'),
            
            // 输入框信息
            inputName: textInput ? this.getAttributeValue(textInput, 'name') : '',
            inputPlaceholder: textInput ? this.getAttributeValue(textInput, 'placeholder') : '',
            inputType: textInput ? this.getAttributeValue(textInput, 'type') : 'text',
            inputId: textInput ? this.getAttributeValue(textInput, 'id') : '',
            inputClass: textInput ? this.getAttributeValue(textInput, 'class') : '',
            inputRequired: textInput ? textInput.hasAttribute('required') : false,
            inputAutocomplete: textInput ? this.getAttributeValue(textInput, 'autocomplete') : '',
            
            // 按钮信息
            submitButton: this.getSubmitButtonInfo(formElement),
            
            // 完整HTML（可选）
            outerHTML: formElement.outerHTML
        };
        
        return formInfo;
    }

    /**
     * 获取提交按钮信息
     * @param {Element} formElement - 表单元素
     * @returns {Object} 按钮信息
     */
    getSubmitButtonInfo(formElement) {
        const submitButton = formElement.querySelector('button[type="submit"], input[type="submit"]');
        if (!submitButton) return null;
        
        return {
            type: submitButton.tagName.toLowerCase(),
            text: submitButton.textContent?.trim() || submitButton.value || '',
            id: this.getAttributeValue(submitButton, 'id'),
            className: this.getAttributeValue(submitButton, 'class'),
            iconClass: this.getIconClass(submitButton)
        };
    }

    /**
     * 获取图标类名
     * @param {Element} element - 元素
     * @returns {string} 图标类名
     */
    getIconClass(element) {
        const icon = element.querySelector('i[class*="icon"], span[class*="icon"]');
        return icon ? this.getAttributeValue(icon, 'class') : '';
    }

    /**
     * 安全获取属性值
     * @param {Element} element - DOM元素
     * @param {string} attribute - 属性名
     * @returns {string} 属性值
     */
    getAttributeValue(element, attribute) {
        return element.getAttribute(attribute) || '';
    }

    /**
     * 将提取的信息转换为CSV格式
     * @param {Array} forms - 表单信息数组
     * @returns {string} CSV格式的字符串
     */
    toCSV(forms = this.forms) {
        if (!forms || forms.length === 0) return '';
        
        const headers = [
            '索引', 'Action', 'Method', 'ID', 'Name', '表单类名',
            '自动完成', 'OnSubmit', '输入框名称', '输入框占位符',
            '输入框类型', '输入框ID', '输入框类名', '是否必填',
            '按钮类型', '按钮文本', '按钮类名', '图标类名'
        ];
        
        const rows = forms.map(form => [
            form.index,
            `"${form.action}"`,
            `"${form.method}"`,
            `"${form.id}"`,
            `"${form.name}"`,
            `"${form.formClass}"`,
            `"${form.autocomplete}"`,
            `"${form.onsubmit}"`,
            `"${form.inputName}"`,
            `"${form.inputPlaceholder}"`,
            `"${form.inputType}"`,
            `"${form.inputId}"`,
            `"${form.inputClass}"`,
            form.inputRequired ? '是' : '否',
            `"${form.submitButton?.type || ''}"`,
            `"${form.submitButton?.text || ''}"`,
            `"${form.submitButton?.className || ''}"`,
            `"${form.submitButton?.iconClass || ''}"`
        ]);
        
        return [headers, ...rows].map(row => row.join(',')).join('\n');
    }

    /**
     * 打印表单信息摘要
     * @param {Array} forms - 表单信息数组
     */
    printSummary(forms = this.forms) {
        console.log(`共提取到 ${forms.length} 个表单信息:\n`);
        
        forms.forEach(form => {
            console.log(`表单 ${form.index}:`);
            console.log(`  Action: ${form.action}`);
            console.log(`  Method: ${form.method}`);
            console.log(`  Input Name: ${form.inputName}`);
            console.log(`  Placeholder: ${form.inputPlaceholder}`);
            console.log(`  Required: ${form.inputRequired ? '是' : '否'}`);
            console.log(`  OnSubmit: ${form.onsubmit}`);
            console.log('');
        });
    }
}

// 使用示例
function demo() {
    // 示例HTML内容
    const htmlForms = [
        '<form action="/index.php/vod/search.html" id="search" method="get" name="search" onsubmit="return qrsearch();">\n <input autocomplete="off" class="mac_wd form-control" name="wd" placeholder="请输入关键词..." type="text" value=""/>\n <button class="submit" id="searchbutton" type="submit">\n  <i class="icon iconfont icon-search">\n  </i>\n </button>\n</form>',
        '<form action="/search/" autocomplete="off" class="zanpian_search" data-limit="10" id="formsearch" method="post" name="formsearch">\n <input class="form-control zanpian_wd" id="wd" name="wd" placeholder="输入影片关键词..." required="" type="text"/>\n <button class="btn btn-search" type="submit">\n  <i class="icon iconfont">\n   \n  </i>\n </button>\n</form>'
    ];
    
    const extractor = new FormExtractor();
    
    // 提取所有表单信息
    const allForms = [];
    htmlForms.forEach(html => {
        const forms = extractor.extractForms(html);
        allForms.push(...forms);
    });
    
    // 打印摘要
    extractor.printSummary(allForms);
    
    // 输出CSV
    console.log('CSV格式输出:');
    console.log(extractor.toCSV(allForms));
    
    return allForms;
}

// 导出供其他模块使用
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FormExtractor;
}

// 如果在浏览器环境中运行，将类添加到全局作用域
if (typeof window !== 'undefined') {
    window.FormExtractor = FormExtractor;
}