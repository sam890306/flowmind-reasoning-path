# 给操作员：接入研究后端

这一页写给同时运行研究后端和控制台的人。完整的数据格式见代码仓库中的文件 docs/DATA_CONTRACT.md，这里是简要版。

## 数据如何到达

研究后端只发起出站调用。它把批次发送到一个端点：

```
POST /api/agent/ingest
```

并在 Authorization 请求头中携带**智能体令牌**（agent token）。一个批次指明一次活动，并可携带以下任意部分：`state`、`hypotheses`、`events`、`logs`、`usage`、`questions`。批次可以安全地重复发送。

## 创建智能体令牌

在 **Access** 页面的 Tokens 部分，选择范围"agent"并创建令牌。令牌只显示一次，之后以哈希形式保存。只有操作员可以创建智能体令牌。在同一个列表里可以吊销令牌。

## research 数据块

`state` 中带有 `research` 对象的活动就是研究类活动。没有它，活动会按代码优化类活动显示。这个数据块包含：

- `verdict`、`score`、`baseline`：留出数据上的结果；
- `protocol`：哈希值、冻结时间和登记的指标原文；
- `benchmark`：每一个留出数据上的数字，以及随时间的每一次测量——答案那句话、两幅图和回放都由它生成；
- `ledger`、`review`、`agents`、`caveats`、`round`、`backends`、`spend`；
- `startedAt` 和 `deliveredAt`，让回填的运行显示正确的日期。

docs/DATA_CONTRACT.md 的第 9 节给出每个字段、大小限制，以及基准视图能识别的命名规律。

## 怎样让结果页更好读

- 成对的数字命名为 `<x>_method` 和 `<x>_baseline`，区间命名为 `<x>_ci_low` 和 `<x>_ci_high`。
- 如果希望显示置信水平，把它写进名称里。
- 发送 `benchmark.plain`：一句话说明头条数字的含义。在此之前，控制台会自己拼一句。
- 回填的运行请发送 `usage[].at`。

## 后端目前还不做的事

它不会轮询命令队列，所以控制台上的控件对研究运行没有作用。见[你现在能控制什么、不能控制什么](what-you-can-control)。

## 静态演示版

`npm run demo:export` 和 `npm run build:demo` 会生成控制台的只读副本。README 说明了导出时会移除和扫描哪些内容。
