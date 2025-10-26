import requests
import csv
import time
import random
from bs4 import BeautifulSoup
from urllib.parse import urlparse, urlunparse
import os

# 配置参数
TXT_FILE_PATH = "websites.txt"  # 存放网站地址的TXT文件路径
CSV_FILE_PATH = "search_html_results.csv"  # 输出的CSV文件路径
TIMEOUT = 10  # 超时时间(秒)
DELAY_RANGE = (1, 3)  # 请求间隔范围(秒)，避免过快请求被反爬

# 模拟浏览器的请求头，减少被反爬的概率
USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.1 Safari/605.1.15",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:89.0) Gecko/20100101 Firefox/89.0"
]

def read_websites_from_txt(file_path):
    """从TXT文件读取网站地址列表"""
    if not os.path.exists(file_path):
        print(f"错误：未找到文件 {file_path}")
        return []
    
    websites = []
    with open(file_path, 'r', encoding='utf-8') as f:
        for line in f:
            url = line.strip()
            if url:
                # 确保URL以http://或https://开头
                if not url.startswith(('http://', 'https://')):
                    url = f"http://{url}"
                websites.append(url)
    return websites

def normalize_url(url):
    """标准化URL，移除路径和参数，只保留域名"""
    parsed = urlparse(url)
    return urlunparse((parsed.scheme, parsed.netloc, '', '', '', ''))

def extract_search_html(html_content):
    """从HTML内容中提取站内搜索相关的HTML结构"""
    soup = BeautifulSoup(html_content, 'lxml')
    
    # 常见的搜索相关元素选择器
    search_selectors = [
        'form[action*="search"]',  # 包含search的表单
        'form[method="get"][action*="?"]',  # GET方法的表单
        'input[type="search"]',  # 搜索类型的输入框
        'input[name*="search"]',  # name包含search的输入框
        'input[name*="query"]',   # name包含query的输入框
        'input[name="q"]',        # name为q的输入框(常见于搜索)
        'div[id*="search"]',      # id包含search的div
        'div[class*="search"]'    # class包含search的div
    ]
    
    # 尝试各种选择器查找搜索相关元素
    for selector in search_selectors:
        elements = soup.select(selector)
        if elements:
            # 返回找到的第一个元素的完整HTML
            return elements[0].prettify()
    
    # 如果没找到明显的搜索元素，尝试查找所有表单
    forms = soup.find_all('form')
    if forms:
        return forms[0].prettify()
    
    # 都没找到
    return "未找到明显的站内搜索部分"

def crawl_website(url):
    """爬取单个网站并提取搜索部分HTML"""
    try:
        # 随机选择一个用户代理
        headers = {
            "User-Agent": random.choice(USER_AGENTS),
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.5"
        }
        
        # 发送请求
        response = requests.get(url, headers=headers, timeout=TIMEOUT, allow_redirects=True)
        response.raise_for_status()  # 抛出HTTP错误状态码
        
        # 确保编码正确
        response.encoding = response.apparent_encoding
        
        # 提取搜索相关HTML
        search_html = extract_search_html(response.text)
        return True, search_html
    
    except requests.exceptions.RequestException as e:
        return False, f"请求错误: {str(e)}"
    except Exception as e:
        return False, f"处理错误: {str(e)}"

def save_to_csv(results):
    """将结果保存到CSV文件"""
    with open(CSV_FILE_PATH, 'w', newline='', encoding='utf-8') as f:
        writer = csv.writer(f)
        # 写入表头
        writer.writerow(["网站地址", "站内搜索部分HTML", "状态"])
        
        # 写入数据
        for url, search_html, status in results:
            writer.writerow([url, search_html, status])
    
    print(f"结果已保存到 {CSV_FILE_PATH}")

def main():
    print("开始爬取网站站内搜索部分HTML...")
    
    # 读取网站列表
    websites = read_websites_from_txt(TXT_FILE_PATH)
    if not websites:
        print("没有可处理的网站地址，程序退出")
        return
    
    print(f"共读取到 {len(websites)} 个网站地址")
    
    results = []
    
    # 逐个爬取网站
    for i, url in enumerate(websites, 1):
        print(f"\n处理第 {i}/{len(websites)} 个网站: {url}")
        
        # 爬取并提取信息
        success, content = crawl_website(url)
        
        # 记录结果
        status = "成功" if success else "失败"
        results.append((url, content, status))
        
        print(f"处理状态: {status}")
        
        # 随机延迟，避免被反爬
        if i < len(websites):  # 最后一个网站不需要延迟
            delay = random.uniform(*DELAY_RANGE)
            time.sleep(delay)
    
    # 保存结果到CSV
    save_to_csv(results)
    print("\n爬取任务完成")

if __name__ == "__main__":
    main()