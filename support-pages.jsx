function CreditMeterVisual({ account, effectiveLimit, creditRemaining, shortMoney }) {
  const total = effectiveLimit(account);
  const scale = Math.max(total, Number(account.used || 0) + Number(account.reserved || 0), 1);
  const usedPct = Math.min(100, account.used / scale * 100);
  const reservePct = Math.min(100 - usedPct, account.reserved / scale * 100);
  return <div className="credit-meter"><div className="credit-track"><span className="credit-used" style={{ width: `${usedPct}%` }}></span><span className="credit-reserved" style={{ width: `${reservePct}%` }}></span></div><div className="credit-meter-labels"><span>已占用 {shortMoney(account.used)}</span><span>可用 {shortMoney(Math.max(0, creditRemaining(account)))}</span></div></div>;
}

function CustomerManagement({ data, individual = false, money, effectiveLimit, creditRemaining, overdueFor, simTime, openAccount, onRecharge, commit, exportCsv }) {
  const { Icon, Button, Panel, Metric, Empty } = window;
  const [query,setQuery]=React.useState("");
  const [status,setStatus]=React.useState("全部状态");
  const [fund,setFund]=React.useState("全部资金状态");
  const [sort,setSort]=React.useState("registered");
  const [direction,setDirection]=React.useState(-1);
  const [selected,setSelected]=React.useState(null);
  const [tab,setTab]=React.useState("基本信息");
  const [editingThreshold,setEditingThreshold]=React.useState(false);
  const [thresholdValue,setThresholdValue]=React.useState("");
  const [editTarget,setEditTarget]=React.useState(null);
  const [editSales,setEditSales]=React.useState("");
  const [editThreshold,setEditThreshold]=React.useState("");
  const [editReason,setEditReason]=React.useState("");
  const [consumeAmount,setConsumeAmount]=React.useState("30000");
  const [consumePreview,setConsumePreview]=React.useState(null);
  const [consumeOpen,setConsumeOpen]=React.useState(false);
  const consumptionByMerchant=new Map();
  [...(data.calls||[]).map(call=>({merchantId:call.merchantId,amount:call.amount})),...(data.usageEvents||[]).map(event=>({merchantId:event.merchantId,amount:event.amount}))].forEach(item=>consumptionByMerchant.set(item.merchantId,(consumptionByMerchant.get(item.merchantId)||0)+Number(item.amount||0)));
  const profileFixtures = {
    "MCH-10028": {email:"finance.demo10028@example.invalid",phone:"13800001028"},
    "MCH-10041": {email:"finance.demo10041@example.invalid",phone:"13900001041"},
    "MCH-10072": {email:"finance.demo10072@example.invalid",phone:"13700001072"},
    "MCH-10132": {email:"finance.demo10132@example.invalid",phone:"13600001132"}
  };
  const people = individual ? (data.individuals||[]) : [
    ...data.accounts.map(account=>({id:account.merchantId,name:account.merchant,account,status:account.status,cash:Number(account.cash||0),consume:Number(account.consume ?? (consumptionByMerchant.get(account.merchantId)||0)),registered:account.registered||"2026-01-01 09:00",lastActive:account.lastActive||"2026-11-17 09:00",threshold:account.threshold??500,sales:account.owner||"陈予安",email:account.email||profileFixtures[account.merchantId]?.email||"",phone:account.phone||profileFixtures[account.merchantId]?.phone||"",sample:true})),
    ...(data.prospects||[]).map(prospect=>({id:prospect.merchantId,name:prospect.name,status:prospect.customerStatus||"正常",cash:Number(prospect.cashBalance||0),consume:Number(prospect.consume ?? (consumptionByMerchant.get(prospect.merchantId)||0)),registered:prospect.registered||"2026-01-01 09:00",lastActive:prospect.lastActive||"2026-11-17 09:00",threshold:prospect.threshold??500,sales:prospect.owner,email:"",phone:"",sample:true}))
  ];
  const available = customer => customer.cash <= 0 ? "欠费" : customer.cash <= Number(customer.threshold||0) ? "预警" : "正常";
  const rows=people.filter(customer=>{
    const text=`${customer.name} ${customer.id} ${customer.email} ${customer.phone} ${customer.sales||""}`.toLowerCase();
    return (!query||text.includes(query.toLowerCase()))&&(status==="全部状态"||customer.status===status)&&(fund==="全部资金状态"||available(customer)===fund);
  }).sort((a,b)=>{
    const value=sort==="name"?a.name:sort==="cash"?a.cash:sort==="consume"?a.consume:sort==="active"?a.lastActive:a.registered;
    const other=sort==="name"?b.name:sort==="cash"?b.cash:sort==="consume"?b.consume:sort==="active"?b.lastActive:b.registered;
    return (value<other?-1:value>other?1:0)*direction;
  });
  const changeSort=key=>{setDirection(current=>sort===key?-current:-1);setSort(key);};
  const toggleSort=(key,label)=><button className="table-sort" onClick={()=>changeSort(key)}>{label} {sort===key?(direction===1?"↑":"↓"):"↕"}</button>;
  const exportRows=()=>exportCsv(individual?"individual-customers.csv":"enterprise-customers.csv",[[individual?"个人昵称":"企业名称","客户 ID","邮箱","手机号","客户状态","资金状态","可用余额","累计消费","跟进商务","注册时间","最近活跃"],...rows.map(c=>[c.name,c.id,c.email,c.phone,c.status,available(c),c.cash,c.consume,c.sales,c.registered,c.lastActive])]);
  const salesOptions=[...new Set([...data.accounts.map(account=>account.owner),...(data.prospects||[]).map(prospect=>prospect.owner),"陈予安","王璐"].filter(Boolean))];
  const calls=[
    ...(data.calls||[]).filter(call=>call.merchantId===selected?.id).map(call=>({id:call.callId,model:call.model,member:"平台结算",key:"—",at:call.completedAt,tokens:"未提供",cash:call.cashPaid,gift:0,credit:call.creditPaid,amount:call.amount,result:call.status,settle:call.status,price:"已结算价格快照未提供",bill:call.receivableId,sample:false})),
    ...(data.usageEvents||[]).filter(event=>event.merchantId===selected?.id).map(event=>({id:event.id,model:event.model,member:event.member||"演示操作",key:event.key||"sk-***-demo",at:event.at,tokens:event.tokens||"按模拟金额折算",cash:event.cash,gift:event.gift,credit:event.credit,amount:event.amount,result:event.status,settle:event.status,price:event.price||"演示价格快照",bill:event.receivableId||"",sample:event.sample}))
  ].sort((a,b)=>String(b.at).localeCompare(String(a.at)));
  const receipts=(data.receipts||[]).filter(receipt=>receipt.merchantId===selected?.id).sort((a,b)=>b.receivedAt.localeCompare(a.receivedAt));
  const receivableBills=(data.receivables||[]).filter(receivable=>receivable.merchantId===selected?.id).map(bill=>({...bill,source:"正式账款"}));
  const receivableIds=new Set(receivableBills.map(bill=>bill.id));
  const supplementalBills=(data.creditBills||[]).filter(bill=>bill.merchantId===selected?.id&&!receivableIds.has(bill.id)&&!receivableIds.has(bill.receivableId)).map(bill=>({...bill,paid:bill.paid||0,source:"补充账款"}));
  const bills=[...receivableBills,...supplementalBills].sort((a,b)=>String(b.period).localeCompare(String(a.period))||String(b.id).localeCompare(String(a.id)));
  const statements=(data.statements||[]).filter(statement=>statement.merchantId===selected?.id).sort((a,b)=>b.period.localeCompare(a.period));
  const statementDetails=statements.flatMap(statement=>statement.details||[]).filter(row=>row.service!=="费用调整");
  const modelNames=[...new Set([...calls.map(call=>call.model),...statementDetails.map(row=>row.model)].filter(Boolean))];
  const modelRows=modelNames.map(modelName=>{
    const detail=statementDetails.find(row=>row.model===modelName);
    const hasCall=calls.some(call=>call.model===modelName);
    return {name:modelName,api:hasCall?"已有调用记录":"未提供",authorization:"未提供",rpmTpm:"未提供",price:detail?.price||"未提供",version:detail?.version||"未提供",config:"只读"};
  });
  const tabs=["基本信息","资金与充值","消费明细","模型权益（只读）","授信管理","信用账款"];
  const saveThreshold=()=>{
    const amount=Number(thresholdValue);
    if(!Number.isFinite(amount)||amount<0)return;
    const thresholdLabel=selected.threshold||0;
    if(individual)commit(`更新客户预警阈值 ${selected.id}`,`演示资料｜${thresholdLabel} → ${amount}`,prev=>({...prev,individuals:prev.individuals.map(person=>person.id===selected.id?{...person,threshold:amount}:person)}));
    else commit(`更新客户预警阈值 ${selected.id}`,`演示资料｜${thresholdLabel} → ${amount}`,prev=>({...prev,accounts:prev.accounts.map(account=>account.merchantId===selected.id?{...account,threshold:amount}:account)}));
    setSelected(current=>({...current,threshold:amount}));setEditingThreshold(false);
  };
  const beginEdit=(customer,event)=>{
    event?.stopPropagation();
    setEditTarget(customer);setEditSales(customer.sales||"");setEditThreshold(String(customer.threshold??500));setEditReason("");
  };
  const saveProfile=()=>{
    const amount=Number(editThreshold);
    if(!editTarget||!/^\d+(\.\d{1,2})?$/.test(editThreshold)||!Number.isFinite(amount)||amount>99999999.99||!editReason.trim())return;
    const beforeSales=editTarget.sales||"未分配";
    const nextSales=individual?beforeSales:editSales||"";
    commit(individual?`编辑预警阈值 ${editTarget.id}`:`编辑商务与预警 ${editTarget.id}`,`客户资料｜商务 ${beforeSales} → ${nextSales||"未分配"}；阈值 ${money(editTarget.threshold||500)} → ${money(amount)}；原因：${editReason.trim()}`,prev=>({...prev,
      accounts:prev.accounts.map(account=>account.merchantId===editTarget.id?{...account,owner:nextSales,threshold:amount}:account),
      prospects:(prev.prospects||[]).map(prospect=>prospect.merchantId===editTarget.id?{...prospect,owner:nextSales,threshold:amount}:prospect),
      individuals:(prev.individuals||[]).map(person=>person.id===editTarget.id?{...person,threshold:amount}:person)
    }));
    setSelected(current=>current?.id===editTarget.id?{...current,sales:nextSales,threshold:amount}:current);setEditTarget(null);
  };
  const runConsumePreview=()=>{
    const amount=Number(consumeAmount), account=selected?.account, cash=Math.max(0,Number(selected?.cash||0)), credit=Math.max(0,account?creditRemaining(account):0), overdue=account?Number(overdueFor(account)||0):0;
    const grace=account?.extension?.status==="生效中"&&(!account.extension.until||account.extension.until>simTime);
    const availableTotal=cash+credit;
    const blocked=!(amount>0)||overdue>0&&!grace||amount>availableTotal;
    setConsumePreview({amount,cash:Math.min(cash,Math.max(0,amount)),gift:0,credit:Math.max(0,Math.min(credit,amount-cash)),overdue,grace,availableTotal,blocked,reason:!(amount>0)?"请输入正数金额":overdue>0&&!grace?"存在逾期账款且没有有效延停，调用应被拒绝。":amount>availableTotal?"现金与可用授信合计不足，调用应被拒绝。":"校验通过：现金优先，信用补足。"});
  };
  const detail = selected && <div className="drawer-backdrop customer-detail-backdrop" onMouseDown={event=>event.target===event.currentTarget&&setSelected(null)}><section className="drawer customer-drawer"><header className="drawer-head"><div className="customer-heading"><button className="detail-back" onClick={()=>setSelected(null)}><Icon name="chevron" size={14}/>返回客户列表</button><div className="drawer-kicker">CUSTOMER / {individual?"INDIVIDUAL":"ENTERPRISE"}</div><div className="drawer-title">{selected.name}</div><div className="drawer-meta">{selected.id} · {individual?"个人客户":"企业客户"} · {selected.lastActive?`最近活跃 ${selected.lastActive}`:"演示资料"}</div></div><div className="inline-actions customer-head-actions"><span className={`status-chip ${available(selected)==="欠费"?"bad":available(selected)==="预警"?"warn":"good"}`}>{selected.status} · {available(selected)}</span></div></header><div className="drawer-body"><div className="customer-balance-grid"><Metric label="可用余额" value={money(selected.cash+(selected.account?Math.max(0,creditRemaining(selected.account)):0))} foot="现金 + 可用授信" icon="wallet"/><Metric label="现金余额" value={money(selected.cash)} foot="不含赠送余额" icon="receipt"/><Metric label="可用授信" value={individual?"—":money(selected.account?Math.max(0,creditRemaining(selected.account)):0)} foot={individual?"个人客户不涉及授信":"额度 - 占用 - 预占"} icon="credit"/><Metric label="冻结 / 预占" value={money(selected.account?.reserved||0)} foot="当前授信预占" icon="lock"/><Metric label="未偿还信用" value={individual?"—":money(selected.account?.used||0)} foot={individual?"个人客户不涉及信用账款":"当前账户信用占用"} icon="ledger" tone={selected.account?.used?"attention":""}/></div><div className="tabs">{tabs.map(item=><button key={item} className={`tab ${tab===item?"active":""}`} onClick={()=>setTab(item)}>{item}</button>)}</div>
    {tab==="基本信息"&&<Panel title={individual?"个人基本信息":"企业基本信息"} icon={individual?"user":"building"}><div className="detail-list"><span>客户名称</span><strong>{selected.name}</strong><span>客户 ID</span><strong className="mono">{selected.id}</strong><span>邮箱</span><strong>{selected.email||"未绑定"}</strong><span>手机号</span><strong>{selected.phone||"未绑定"}</strong><span>客户状态</span><strong>{selected.status}</strong><span>注册时间</span><strong>{selected.registered}</strong><span>最近活跃</span><strong>{selected.lastActive}</strong>{!individual&&<><span>跟进商务</span><strong>{selected.sales||"未分配"}</strong></>}<span>资金预警阈值</span><strong>{individual?<>{editingThreshold?<span className="inline-actions"><input className="field" type="number" min="0" step="0.01" value={thresholdValue} onChange={event=>setThresholdValue(event.target.value)}/><button className="btn btn-sm btn-primary" onClick={saveThreshold}>保存</button><button className="btn btn-sm" onClick={()=>setEditingThreshold(false)}>取消</button></span>:<span>{money(selected.threshold||0)} <button className="btn-link" onClick={()=>{setThresholdValue(String(selected.threshold||0));setEditingThreshold(true);}}>编辑</button></span>}</>:<>{money(selected.threshold||500)}<span className="table-sub">编辑入口在企业客户列表行操作</span></>}</strong></div><p className="form-help">注册资料与余额只读；企业商务归属和资金预警阈值请从企业客户列表行操作修改。个人资料与企业联系人为本地演示数据，不代表真实注册信息。</p></Panel>}
    {tab==="资金与充值"&&<>{individual&&<div className="grid grid-3"><Metric label="可用余额" value={money(selected.cash)} foot="客户当前可用现金" icon="wallet"/><Metric label="资金状态" value={available(selected)} foot={`预警阈值 ${money(selected.threshold||0)}`} icon="alert" tone={available(selected)==="欠费"?"negative":available(selected)==="预警"?"attention":""}/><Metric label="已登记到账" value={money(receipts.filter(receipt=>receipt.status==="已完成").reduce((sum,receipt)=>sum+Number(receipt.amount||0),0))} foot="以已完成到账记录为准" icon="receipt"/></div>}<div className={`inline-actions section-gap ${individual?"":"customer-recharge-actions"}`}>{!individual&&<Button kind="btn-primary" icon="plus" onClick={()=>onRecharge(selected.id)}>去充值</Button>}{individual&&<Button onClick={()=>{setTab("消费明细");}}>查看消费明细</Button>}</div><Panel title={individual?"到账与充值记录":"充值记录"} icon="receipt" flush><div className="table-wrap"><table><thead><tr><th>到账编号</th><th>金额</th><th>到账时间</th><th>付款方</th><th>状态</th></tr></thead><tbody>{receipts.map(receipt=><tr key={receipt.id}><td>{receipt.id}<span className="table-sub">{receipt.bankRef}</span></td><td className="amount">{money(receipt.amount)}</td><td>{receipt.receivedAt}</td><td>{receipt.payer||"—"}</td><td>{receipt.status}</td></tr>)}</tbody></table>{!receipts.length&&<Empty title={individual?"暂无到账记录":"暂无充值记录"} hint="登记、审核和入账仍由现有到账工作流处理。"/>}</div></Panel></>}
    {tab==="消费明细"&&<Panel title="消费明细" subtitle="按实际用量与生效价格结算；模拟消费只生成分配预览，不写入余额或信用账款。" icon="pulse" flush><div className="drawer-actions"><Button kind="btn-primary" icon="pulse" onClick={()=>{setConsumeOpen(open=>!open);setConsumePreview(null);}}>模拟消费并查看资金分配</Button><Button icon="download" onClick={()=>exportCsv(`${selected.id}-usage.csv`,[["请求 / 模型","成员 / API Key","请求时间","输入 / 输出 Token","现金 / 赠送 / 信用","客户金额","最终结果 / 结算","价格 / 策略版本","关联账款"],...calls.map(call=>[`${call.id} · ${call.model}`,`${call.member} · ${call.key}`,call.at,call.tokens,`${money(call.cash||0)} / ${money(call.gift||0)} / ${money(call.credit||0)}`,call.amount,`${call.result} / ${call.settle}`,call.price,call.bill||"—"])])}>导出明细</Button></div>{consumeOpen&&<div className="simulation-panel"><div className="simulation-form"><label>模拟消费金额（CNY）<input className="field" type="number" min="0.01" step="0.01" value={consumeAmount} onChange={event=>{setConsumeAmount(event.target.value);setConsumePreview(null);}}/></label><Button kind="btn-primary" onClick={runConsumePreview}>校验并预览分配</Button></div>{consumePreview&&<div className={`simulation-result ${consumePreview.blocked?"blocked":"passed"}`}><strong>{consumePreview.reason}</strong><div className="simulation-split"><span>现金支付<b>{money(consumePreview.cash)}</b></span><span>赠送余额<b>{money(consumePreview.gift)}</b></span><span>信用补足<b>{money(consumePreview.credit)}</b></span><span>可用合计<b>{money(consumePreview.availableTotal)}</b></span></div><small>此预览不会调用模型、扣减余额、增加授信占用或生成账款。实际消费必须由计费结算流程写入。</small></div>}</div>}<div className="table-wrap"><table><thead><tr><th>请求 / 模型</th><th>成员 / API Key</th><th>请求时间</th><th>输入 / 输出 Token</th><th>现金 / 赠送 / 信用</th><th>客户金额</th><th>最终结果 / 结算</th><th>价格 / 策略版本</th><th>关联账款</th></tr></thead><tbody>{calls.map(call=><tr key={call.id}><td className="mono">{call.id}<span className="table-sub">{call.model}</span></td><td>{call.member}<span className="table-sub mono">{call.key}</span></td><td>{call.at}</td><td>{call.tokens}</td><td className="amount">{money(call.cash||0)} / {money(call.gift||0)} / {money(call.credit||0)}</td><td className="amount strong">{money(call.amount)}</td><td>{call.result}<span className="table-sub">{call.settle}</span></td><td>{call.price}</td><td className="mono">{call.bill||"—"}</td></tr>)}</tbody></table>{!calls.length&&<Empty title="暂无消费明细" hint="未提供该客户的逐笔调用数据。"/>}</div></Panel>}
    {tab==="模型权益（只读）"&&<Panel title="模型权益（只读）" subtitle="已生效客户模型策略；官网展示不等于 API 可调用，当前项目未提供的策略字段明确显示为未提供。" icon="pulse" flush><div className="table-wrap"><table><thead><tr><th>平台模型</th><th>API / 官网</th><th>最终授权</th><th>RPM / TPM</th><th>输入 / 输出 CNY/百万</th><th>生效版本</th><th>配置入口</th></tr></thead><tbody>{modelRows.map(row=><tr key={row.name}><td><strong>{row.name}</strong></td><td><Badge tone={row.api==="未提供"?"neutral":"good"}>{row.api}</Badge><span className="table-sub">{row.api==="未提供"?"未找到逐笔调用记录":"当前数据可证明已被调用"}</span></td><td><Badge tone="neutral">{row.authorization}</Badge></td><td>{row.rpmTpm}</td><td>{row.price}</td><td>{row.version}</td><td>只读</td></tr>)}</tbody></table>{!modelRows.length&&<Empty title="暂无模型权益记录" hint="没有客户级模型使用或授权快照，未推测展示权益。"/>}</div></Panel>}
    {tab==="授信管理"&&<>{selected.account?<><div className="grid grid-3"><Metric label="授信状态" value={selected.account.status} foot="沿用授信台账状态" icon="credit"/><Metric label="当前有效额度" value={money(effectiveLimit(selected.account))} foot="基础额度及有效临时额度" icon="ledger"/><Metric label="可用信用" value={money(creditRemaining(selected.account))} foot={`已占用 ${money(selected.account.used)} · 预占 ${money(selected.account.reserved)}`} icon="lock"/></div><div className="section-gap"><Button onClick={()=>{setSelected(null);openAccount(selected.account);}}>打开授信台账详情</Button></div></>:<Empty title="该企业尚无授信账户" hint="如需申请授信，请使用企业客户列表中的授信流程。"/>}</>}
    {tab==="信用账款"&&<Panel title="信用账款" subtitle="展示该企业名下全部正式账款及尚未生成正式应收的补充账款；状态沿用当前账务数据。" icon="ledger" flush><div className="table-wrap"><table><thead><tr><th>消费账期 / 账款编号</th><th>月度对账单</th><th>信用消费金额</th><th>已偿还金额</th><th>剩余待还金额</th><th>付款截止时间</th><th>状态</th><th>来源</th></tr></thead><tbody>{bills.map(bill=><tr key={bill.id}><td>{bill.period}<span className="table-sub mono">{bill.id}</span></td><td className="mono">{bill.statementId||bill.relatedStatement||"—"}</td><td className="amount">{money(bill.amount)}</td><td className="amount">{money(bill.paid)}</td><td className="amount strong">{money(Math.max(0,Number(bill.amount||0)-Number(bill.paid||0)))}</td><td>{bill.dueAt||"待发布"}</td><td>{bill.status}</td><td>{bill.source}</td></tr>)}</tbody></table>{!bills.length&&<Empty title="暂无信用账款"/>}</div>{statements.length>0&&<div className="form-help">关联月度对账单：{statements.map(statement=>`${statement.period} · ${statement.id} · ${statement.status}`).join("；")}</div>}</Panel>}
  </div></section></div>;
  return <><div className="page-head"><div><div className="page-eyebrow">CUSTOMER / {individual?"INDIVIDUAL":"ENTERPRISE"}</div><h1 className="page-title">{individual?"个人客户":"企业客户"}</h1><p className="page-description">{individual?"个人账户、资金、消费及模型使用记录。":"企业资料、资金、授信与账款状态分开展示。"}</p></div><div className="head-actions"><Button icon="download" onClick={exportRows}>导出名单</Button></div></div>
    <div className="grid grid-4" style={{marginBottom:14}}><Metric label={individual?"个人客户":"企业客户"} value={`${people.length}`} foot="演示客户档案总数" icon={individual?"user":"building"}/><Metric label="正常服务中" value={`${people.filter(customer=>customer.status!=="禁用"&&available(customer)!=="欠费").length}`} foot="启用且余额高于零" icon="check"/><Metric label="资金预警 / 欠费" value={`${people.filter(customer=>available(customer)==="预警").length} / ${people.filter(customer=>available(customer)==="欠费").length}`} foot="按客户预警阈值计算" icon="alert" tone="attention"/><Metric label="累计消费" value={money(people.reduce((sum,customer)=>sum+Number(customer.consume||0),0))} foot="列表客户累计消费字段" icon="wallet"/></div>
    <Panel title={individual?"个人客户列表":"企业客户列表"} subtitle="列表筛选与导出使用当前演示数据；新增测试资料均显式标记为演示。" icon={individual?"user":"building"} flush><div className="toolbar"><div className="toolbar-left"><div className="search-box"><Icon name="search" size={14}/><input className="search-input" placeholder="名称 / 客户 ID / 邮箱 / 手机号" value={query} onChange={event=>setQuery(event.target.value)}/></div><select className="select" value={status} onChange={event=>setStatus(event.target.value)}><option>全部状态</option>{[...new Set(people.map(customer=>customer.status))].map(value=><option key={value}>{value}</option>)}</select><select className="select" value={fund} onChange={event=>setFund(event.target.value)}><option>全部资金状态</option>{["正常","预警","欠费"].map(value=><option key={value}>{value}</option>)}</select><Button onClick={()=>{setQuery("");setStatus("全部状态");setFund("全部资金状态");}}>重置</Button></div><span className="small quiet">{rows.length} / {people.length} 条</span></div><div className="table-wrap"><table><thead><tr><th>客户</th><th>邮箱 / 手机号</th><th>状态</th><th>{toggleSort("cash","可用余额")}</th><th>{toggleSort("consume","累计消费")}</th>{!individual&&<th>跟进商务</th>}<th>{toggleSort("registered","注册时间")}</th><th>{toggleSort("active","最近活跃")}</th><th>操作</th></tr></thead><tbody>{rows.map(customer=><tr key={customer.id}><td><button className="customer-link" onClick={()=>{setSelected(customer);setTab("基本信息");}}><strong>{customer.name}</strong><span className="table-sub mono">{customer.id}{customer.sample?" · 演示":""}</span></button></td><td>{customer.email||"未绑定"}<span className="table-sub">{customer.phone||"未绑定"}</span></td><td>{customer.status} · {available(customer)}</td><td className="amount">{money(customer.cash)}</td><td className="amount">{money(customer.consume)}</td>{!individual&&<td>{customer.sales||"未分配"}</td>}<td>{customer.registered}</td><td>{customer.lastActive}</td><td><div className="inline-actions"><Button size="btn-sm" onClick={()=>{setSelected(customer);setTab("基本信息");}}>详情</Button>{!individual&&<Button size="btn-sm" icon="edit" onClick={event=>beginEdit(customer,event)}>编辑商务与预警</Button>}</div></td></tr>)}</tbody></table>{!rows.length&&<Empty title="没有符合条件的客户"/>}</div><div className="table-foot"><span>共 {rows.length} 条 · 当前浏览器本地演示数据</span><span>资金操作沿用现有审核、入账与抵欠工作流。</span></div></Panel>{detail}{editTarget&&<div className="modal-backdrop" onMouseDown={event=>event.target===event.currentTarget&&setEditTarget(null)}><section className="modal customer-edit-modal"><header className="modal-head"><div><h2>编辑客户商务与预警</h2><p>{editTarget.name} · {editTarget.id} · 客户注册资料及余额只读</p></div><button className="icon-button" aria-label="关闭" onClick={()=>setEditTarget(null)}>×</button></header><div className="modal-body"><div className="form-grid"><label className="field-label">跟进商务<select className="field" value={editSales} onChange={event=>setEditSales(event.target.value)}><option value="">未分配</option>{salesOptions.map(name=><option key={name} value={name}>{name}</option>)}</select></label><label className="field-label">资金预警阈值（CNY）<input className="field" type="number" min="0" max="99999999.99" step="0.01" value={editThreshold} onChange={event=>setEditThreshold(event.target.value)}/></label><label className="field-label full">变更原因<textarea className="field" rows="4" maxLength="500" value={editReason} onChange={event=>setEditReason(event.target.value)} placeholder="例如商务交接或客户协商调整预警阈值"/><small>{editReason.length} / 500</small></label></div></div><footer className="modal-foot"><Button onClick={()=>setEditTarget(null)}>取消</Button><Button kind="btn-primary" disabled={!editReason.trim()||!/^\d+(\.\d{1,2})?$/.test(editThreshold)||!Number.isFinite(Number(editThreshold))||Number(editThreshold)>99999999.99} onClick={saveProfile}>保存资料</Button></footer></section></div>}</>;
}

function DashboardPage({ data, role, actor, can, simTime, statementBillingAt, openNewRequest, openCreditBill, navigate, effectiveLimit, creditRemaining, overdueFor, money, shortMoney }) {
  const { Icon, Button, Panel, Metric, Empty, Badge } = window;
  const [range, setRange] = React.useState("近 7 天");
  const [model, setModel] = React.useState("全部模型");
  const [customFrom, setCustomFrom] = React.useState("");
  const [customTo, setCustomTo] = React.useState("");
  const events = data.usageEvents || [];
  const end = new Date(`${simTime.slice(0,10)}T23:59:59`);
  const start = new Date(end);
  if (range === "今天") start.setDate(start.getDate());
  else if (range === "昨天") { start.setDate(start.getDate()-1); end.setDate(end.getDate()-1); }
  else if (range === "近 7 天") start.setDate(start.getDate()-6);
  else if (range === "近 30 天") start.setDate(start.getDate()-29);
  const filteredEvents = events.filter(event => {
    const date = event.at.slice(0,10);
    const inRange = range === "自定义" ? (!customFrom || date >= customFrom) && (!customTo || date <= customTo) : new Date(`${date}T12:00:00`) >= start && new Date(`${date}T12:00:00`) <= end;
    return inRange && (model === "全部模型" || event.model === model) && event.status === "已结算";
  });
  const spend = filteredEvents.reduce((sum,event)=>sum+Number(event.amount||0),0);
  const consumerIds = [...new Set(filteredEvents.map(event=>event.merchantId))];
  const daily = new Map();
  filteredEvents.forEach(event=>daily.set(event.at.slice(0,10),(daily.get(event.at.slice(0,10))||0)+Number(event.amount||0)));
  const trend = [...daily.entries()].sort((a,b)=>a[0].localeCompare(b[0])).slice(-14);
  const maxTrend = Math.max(1,...trend.map(([,value])=>value));
  const merchantName = merchantId => eventMerchantName(merchantId, data);
  const rank = Object.values(filteredEvents.reduce((acc,event)=>{acc[event.merchantId] ||= {id:event.merchantId,name:event.merchant||merchantName(event.merchantId),amount:0,count:0};acc[event.merchantId].amount+=Number(event.amount||0);acc[event.merchantId].count++;return acc;},{})).sort((a,b)=>b.amount-a.amount).slice(0,8);
  const models = [...new Set(events.map(event=>event.model))];
  const pendingReq = data.requests.filter(r => !["已通过并生效", "已通过待生效", "未通过"].includes(r.status)).length;
  const pendingReceipts = data.receipts.filter(r => r.status === "待核验").length;
  const overdueTotal = data.accounts.reduce((sum, a) => sum + overdueFor(a), 0);
  const latestStatements = data.statements.filter(statement => {
    const rootId = statement.rootId || statement.id;
    return Number(statement.version || 0) === Math.max(...data.statements
      .filter(item => (item.rootId || item.id) === rootId)
      .map(item => Number(item.version || 0)));
  });
  const waitingStatement = latestStatements.filter(s => statementBillingAt(s.period) <= simTime && ["待财务核对", "待发布", "待确认", "异议处理中"].includes(s.status)).length;
  const tasks = [
    ...(can('reversal-approve') ? data.reversals.filter(r=>ReversalPolicy.pending(r.status)&&r.requester!==actor).slice(0,1).map(r=>({title:`资金冲正待财务审核 · ${r.statementId||r.receiptId}`,meta:`${r.id}　申请人 ${r.requester}`,page:'reversalQueue',tone:'warn'})) : []),
    ...(can('finance') ? ['待财务审核','待打款'].flatMap(status=>{const rows=(data.rechargeRefunds||[]).filter(r=>r.status===status);return rows.length?[{title:`充值退款 · ${status}`,meta:`${rows.length} 笔 · ${rows[0].merchant} · ${rows[0].id}`,page:'adjustments',tone:'warn'}]:[];}) : []),
    ...(can('dispute') ? ['已更正待回复','待财务核查'].filter(status=>data.disputes.some(d=>d.status===status)).map(status=>({title:`对账异议 · ${status}`,meta:`${data.disputes.filter(d=>d.status===status).length} 条`,page:'disputes',tone:'warn'})) : []),
    ...(can("finance") ? data.receipts.filter(r => r.status === "待核验").slice(0, 2).map(r => ({ title: `待核验到账 · ${r.merchant}`, meta: `${r.id}　${money(r.amount)}　有效到账 ${r.receivedAt}`, page: "receipts", tone: "warn" })) : []),
    ...(can("approve") ? data.requests.filter(r => r.stage === "approval").slice(0, 1).map(r => ({ title: `申请待授权审批 · ${r.merchant}`, meta: `${r.id}　${r.type}　提交人 ${r.applicant}`, page: "approvals", tone: "info" })) : []),
    ...(can("statement") ? data.creditBills.filter(b => b.type !== "自然月账款" && b.status === "待财务核对").slice(0, 1).map(b => ({ title: `信用账款待财务核对 · ${b.merchant}`, meta: `${b.id}　${b.period}　${b.type} ${money(b.amount)}`, page: "receivables", bill: b, tone: "warn" })) : []),
    ...(can("statement") ? data.creditBills.filter(b => b.type !== "自然月账款" && b.status === "审核通过待发布").slice(0, 1).map(b => ({ title: `信用账款待正式发布 · ${b.merchant}`, meta: `${b.id}　${b.period}　${money(b.amount)}`, page: "receivables", bill: b, tone: "info" })) : []),
    ...(can("refund-approve") ? data.refunds.filter(r => r.status === "待授权审批").slice(0, 1).map(r => ({ title: `消费退款待授权审批 · ${r.merchant}`, meta: `${r.id}　原调用 ${r.callId}　${money(r.requestedAmount)}`, page: "adjustments", tone: "warn" })) : []),
    ...(can("statement") ? latestStatements.filter(s => statementBillingAt(s.period) <= simTime && s.status === "待财务核对").slice(0, 1).map(s => ({ title: `月度对账单待财务核对 · ${s.merchant}`, meta: `${s.period}　V${s.version}　${money(s.amount)}`, page: "statements", tone: "warn" })) : []),
    ...(can("statement") ? latestStatements.filter(s => s.status === "待发布").slice(0, 1).map(s => ({ title: `月度对账单待发布 · ${s.merchant}`, meta: `${s.period}　V${s.version}　${money(s.amount)}`, page: "statements", tone: "info" })) : []),
    ...(can("exception-finance") || can("exception-tech") ? data.exceptions.filter(x => x.status !== "已关闭" && (role !== "tech" || x.ownerRole === "tech")).slice(0, 2).map(x => ({ title: `${x.type} · ${x.merchant}`, meta: `${x.id}　负责人 ${x.owner}　处理时限 ${x.dueAt}`, page: "exceptions", tone: x.severity === "高" ? "warn" : "info" })) : [])
  ].slice(0, 5);
  return <>
    <div className="page-head"><div><div className="page-eyebrow">OPERATIONS / CONTROL ROOM</div><h1 className="page-title">运营总览</h1><p className="page-description">集中查看授信、资金、账款与月度对账的待办；对象状态分开管理。</p></div><div className="head-actions">{can("request")&&<Button kind="btn-primary" icon="plus" onClick={()=>openNewRequest()}>新建授信申请</Button>}{can("statement")&&<Button icon="statement" onClick={()=>navigate("statements")}>月度对账管理</Button>}</div></div>
    <section className="ops-overview">
      <div className="overview-filters"><div className="segmented">{["今天","昨天","近 7 天","近 30 天","自定义"].map(item=><button key={item} className={range===item?"active":""} onClick={()=>setRange(item)}>{item}</button>)}</div><label>模型<select className="select" value={model} onChange={event=>setModel(event.target.value)}><option>全部模型</option>{models.map(item=><option key={item}>{item}</option>)}</select></label>{range==="自定义"&&<><label>开始<input className="date-input" type="date" value={customFrom} onChange={event=>setCustomFrom(event.target.value)}/></label><label>结束<input className="date-input" type="date" value={customTo} onChange={event=>setCustomTo(event.target.value)}/></label></>}</div>
      <div className="overview-caption">数据截至 {simTime} · Asia/Shanghai · CNY · 仅统计已结算用量{events.some(event=>event.sample)&&<span> · 含标记为演示的测试消费样例</span>}</div>
      <div className="grid grid-5"><Metric label="客户消费" value={money(spend)} foot="当前时间范围与模型下已结算消费" icon="wallet"/><Metric label="活跃客户" value={`${consumerIds.length} 家`} foot="时间窗口内有已结算调用" icon="building"/><Metric label="新增客户" value="—" foot="当前主数据没有可靠的注册事件" icon="plus"/><Metric label="消费客户" value={`${consumerIds.length} 家`} foot="至少一笔正金额消费" icon="pulse"/><Metric label="户均消费" value={money(consumerIds.length?spend/consumerIds.length:0)} foot="消费总额 ÷ 消费客户数" icon="credit"/></div>
      <div className="grid grid-4 section-gap"><Metric label="有效授信企业" value={`${data.accounts.filter(a=>a.status==="生效中").length} 家`} foot="当前有效授信账户" icon="building"/><Metric label="有效授信总额" value={shortMoney(data.accounts.filter(a=>a.status==="生效中").reduce((sum,a)=>sum+effectiveLimit(a),0))} foot="基础额度及有效临时额度" icon="credit"/><Metric label="未偿还信用金额" value={shortMoney(data.accounts.reduce((sum,a)=>sum+Number(a.used||0),0))} foot="按当前账户信用占用统计" icon="ledger"/><Metric label="逾期金额及企业数" value={shortMoney(overdueTotal)} foot={`${data.accounts.filter(a=>overdueFor(a)>0).length} 家企业 · 已过付款截止`} icon="alert" tone={overdueTotal?"negative":""}/></div>
      <div className="grid grid-2 section-gap"><Panel title="需要处理" subtitle="按当前身份显示可访问的待办。" icon="alert">{tasks.length?<div className="todo-list">{tasks.map((task,index)=><div className="todo-row" key={index}><span className="todo-icon"><Icon name={task.tone==="warn"?"clock":"file"} size={13}/></span><div><div className="todo-title">{task.title}</div><div className="todo-meta">{task.meta}</div></div><button className="todo-action" onClick={()=>{navigate(task.page);if(task.bill)openCreditBill(task.bill);}}>处理</button></div>)}</div>:<Empty title="当前身份没有待处理任务"/>}</Panel><Panel title="经营趋势" subtitle="按已结算消费完成日期聚合 · CNY" icon="pulse">{trend.length?<div className="trend-chart" role="img" aria-label="已结算消费趋势">{trend.map(([date,value])=><div className="trend-column" key={date} title={`${date} · ${money(value)}`}><span style={{height:`${Math.max(5,value/maxTrend*100)}%`}}/><small>{date.slice(5)}</small></div>)}</div>:<Empty title="所选范围暂无已结算消费" hint="试试扩大日期范围或切换模型。"/>}</Panel></div>
      <div className="section-gap"><Panel title="客户排行 · TOP 8" subtitle="按当前时间范围、模型下的已结算消费排序" icon="building" flush><div className="table-wrap"><table><thead><tr><th>排名</th><th>客户</th><th>调用次数</th><th>消费金额（CNY）</th></tr></thead><tbody>{rank.map((row,index)=><tr key={row.id}><td>{String(index+1).padStart(2,"0")}</td><td>{row.name}<span className="table-sub mono">{row.id}</span></td><td>{row.count}</td><td className="amount strong">{money(row.amount)}</td></tr>)}</tbody></table>{!rank.length&&<Empty title="所选范围暂无客户消费排行"/>}</div></Panel></div>
    </section>
     <div className="page-footer"><span>智算企业运营中心 · 信用与月度对账</span><span>Asia/Shanghai · CNY · 模拟时间 {simTime}</span></div>
  </>;
}

function eventMerchantName(merchantId, data) {
  return data.accounts.find(account=>account.merchantId===merchantId)?.merchant || data.prospects?.find(prospect=>prospect.merchantId===merchantId)?.name || data.individuals?.find(person=>person.id===merchantId)?.name || merchantId;
}

function CreditInvoicePreview({preview}) {
  if (preview.impact) return <CorrectionImpact impact={preview.impact} version={preview.statementVersion}/>;
  return <window.Panel title="自然月信用账款预览" subtitle={`${preview.merchantId} · ${preview.statementId}`} icon="ledger">
    <div className="detail-list">
      <span>信用（含调整）</span><strong>{window.money(preview.creditGross)}</strong>
      <span>出账前已抵欠</span><strong>{window.money(preview.prebillOffset)}</strong>
      <span>本次信用应付</span><strong>{window.money(preview.amount)}</strong>
      <span>付款截止（北京时间）</span><strong>{preview.amount > 0 ? preview.dueAt || '待配置' : '不适用'}</strong>
    </div>
    <div className="check-list">{preview.checks.map(check=><div className="check-row" key={check.label}><strong>{check.passed?'通过':'阻断'}</strong><span>{check.label} · {check.detail}</span></div>)}</div>
  </window.Panel>;
}
window.CreditInvoicePreview = CreditInvoicePreview;

function CorrectionImpact({impact, version}) {
  const {money} = window;
  const groups = [
    { title:'月度对账单', subject:'本期费用', rows:[['现金费用',impact.cash,impact.newCash],['信用费用',impact.gross,impact.newGross],['本期对账合计',impact.total,impact.newTotal]] },
    { title:'信用账款', subject:'应付与还款', rows:[['出账前抵欠',impact.offset,impact.offset],['信用净应付',impact.net,impact.newNet],['出账后已还',impact.paid,impact.paid],['剩余待还',impact.remaining,impact.newRemaining]] }
  ];
  return <section className="section-gap correction-impact"><h3>更正金额对比</h3>
    {groups.map(({title,subject,rows})=><div className="table-wrap" key={title}><table>
      <caption>{title}<span>{subject}</span></caption>
      <thead><tr>{['项目',impact.firstIssue?'上次送审':'生效版',impact.firstIssue?'本次送审':'拟发布版','差额（元）'].map(h=><th scope="col" key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.map(([label,before,after])=>{
        const delta = Math.round((after-before)*100)/100;
        return <tr key={label}><th scope="row">{label}</th><td>{money(before)}</td><td>{money(after)}</td><td>{delta<0?'−':delta>0?'+':''}{money(Math.abs(delta))}</td></tr>;
      })}</tbody>
    </table></div>)}
    <p>{impact.firstIssue ? `V1 首发预计应付 ${money(impact.newNet)}，正式发布前不产生应收` : `对账单 V${version} 发布后：${impact.nextVersion!==impact.version ? `信用账款${impact.version ? `从 V${impact.version} 更新至` : '生成'} V${impact.nextVersion}` : impact.version ? `信用应收不变，保留 V${impact.version}` : '不产生信用应收'}`}。{impact.dueAt && `付款截止：${impact.dueAt}。`}</p>{impact.excess>0&&<p>待财务处理的多付款：{money(impact.excess)}</p>}{impact.issue&&<p className="warning-box">{impact.issue}</p>}</section>;
}

function FormModal({ modal, data, preview, signatureFor, onClose, onSubmit, onWorkflow }) {
  const { useMemo, useState } = React;
  const { Icon, Button, money, nowInput } = window;
  const P=window.CreditPolicy, action=modal.action||'授信开通';
  const inFlightMerchantIds = new Set(data.requests.filter(r=>P.pending(r)&&(action==='延停'?r.type==='延停':true)).map(r=>r.merchantId));
  const accountMerchantOpts = data.accounts.map(a => ({ value: a.merchantId, label: `${a.merchant} · ${a.merchantId}` }));
  const fundOpts=ReceiptPolicy.merchants(data).map(a=>({value:a.merchantId,label:`${a.merchant} · ${a.merchantId}`}));
   const requestMerchantOpts = [...accountMerchantOpts.filter(x=>!inFlightMerchantIds.has(x.value)), ...(data.prospects||[]).filter(p=>!inFlightMerchantIds.has(p.merchantId)).map(p=>({value:p.merchantId,label:`${p.name} · ${p.merchantId}（未申请授信）`}))];
  const requestFields = [
    { name: "merchantId", label: "企业 / 商户 ID", type: "select", required: true, options: requestMerchantOpts, help: "下拉选择关联现有客户；未申请企业提交后才创建授信台账记录。" },
    { name: "type", label: "申请事项", type: "system" },
    { name: "amount", label: "授信金额（CNY）", type: "number", min: 0.01, step: "0.01", required: true, help: "人民币金额，不允许负数；延停场景填写风险上限。" },
    { name: "effectiveAt", label: "生效时间", type: "datetime-local", required: true },
    { name: "expiresAt", label: "失效时间", type: "datetime-local", required: true, help: "失效时间必须晚于生效时间。" },
    { name: "summaryCycle", label: "消费汇总周期", type: "select", required: true, options: [{ value: "自然月", label: "自然月" }] },
    { name: "billingRule", label: "出账规则", type: "text", required: true, placeholder: "默认次月 3 日 18:00 前" },
    { name: "paymentRule", label: "付款规则", type: "text", required: true, placeholder: "默认次月 15 日 23:59:59；特殊约定审批配置" },
    { name: "verificationEvidence", label: "企业及经办核验依据", type: "file", full: true, required: true, accept: ".pdf,.jpg,.jpeg,.png,.doc,.docx", multiple: true, help: "支持 PDF、图片和 Word 文件，可多选；单个文件不超过 5 MB。" },
    { name: "contractAgreement", label: "合同 / 协议", type: "file", full: true, required: true, accept: ".pdf,.jpg,.jpeg,.png,.doc,.docx", multiple: true, help: "请上传已签署合同或信用协议，可多选；单个文件不超过 5 MB。" },
    { name: "businessContact", label: "跟进商务联系人", type: "text", required: true, placeholder: "姓名 / 工号 / 联系方式" },
    { name: "financeContact", label: "财务联系人", type: "text", required: true, placeholder: "姓名 / 邮箱 / 联系方式" },
    { name: "purpose", label: "申请原因及说明", type: "textarea", full: true, required: true },
    { name: "systemRecords", label: "提交人、审批人及审批结果", type: "system", full: true, help: "提交人、审批人、审批时间和审批结果由系统根据实际操作自动记录。" }
  ];
  const definitions = {
    'authorize-extension':{title:'核定延停条件',desc:modal.item?.selectedBillId,fields:[{name:'amount',label:'总风险上限（CNY）',type:'number',min:0.01,step:'0.01',required:true},{name:'creditCap',label:'信用新增上限（CNY）',type:'number',min:0.01,step:'0.01',required:true},{name:'scope',label:'适用服务范围',required:true}],submit:'批准延停'},
    'return-statement':{title:'退回修改',desc:`退回至本轮提交人：${modal.submitterLabel || ''}`,fields:[{name:'problem',label:'问题明细',required:true,full:true},{name:'reason',label:'退回原因',type:'textarea',required:true,full:true}],submit:'确认退回'},
    'revise-statement':{title:modal.item?.status==='已退回待修改'?'修改并重新提交':'修订账单',fields:[{name:'reason',label:'修订说明或补充依据',type:'textarea',required:true,full:true}],submit:'提交复核'},
    'cancel-correction':{title:'撤销本次更正',desc:'原已发布版本及信用账款继续有效。',fields:[{name:'reason',label:'撤销原因',type:'textarea',required:true,full:true}],submit:'确认撤销'},
    'reject-credit':{title:'驳回授信申请',desc:`${modal.item?.id||''} · ${modal.item?.merchant||''}`,fields:[{name:'approvalNote',label:'驳回原因',type:'textarea',required:true,full:true}],submit:'确认驳回'},
    "credit-request": { title: action==='授信开通'?'新建授信申请':`${P.label(action)}申请`, desc: "商务提交后进入授权审批，批准并到达生效时间后执行。", fields: requestFields, submit: "提交授权审批" },
    'receipt-register':{title:'商务充值申请',fields:[{name:'merchantId',label:'归属企业',type:'select',options:fundOpts,required:true},{name:'payer',label:'付款方',required:true},{name:'collectionAccount',label:'收款账户',required:true},{name:'bankRef',label:'银行流水号 / 资金凭证编号',required:true},{name:'amount',label:'金额（CNY）',type:'number',min:0.01,step:'0.01',required:true},{name:'receivedAt',label:'到账时间',type:'datetime-local',required:true},{name:'proof',label:'凭证',type:'file',required:true,accept:'.jpg,.jpeg,.png,.webp,.pdf,.doc,.docx,.xls,.xlsx',multiple:true,full:true,help:'支持 JPG、PNG、WebP、PDF、Word 和 Excel，可混合多选，单个文件不超过 5 MB。'},{name:'memo',label:'备注',type:'textarea'}],submit:'提交登记'},
    'receipt-reject':{title:'驳回到账登记',fields:[{name:'reason',label:'差异及驳回原因',type:'textarea',required:true}],submit:'驳回，不入账'},
    'receipt-confirm':{title:'独立财务核验',desc:`${modal.item?.merchant} · ${modal.item?.bankRef}`,fields:[{name:'summary',label:'登记信息（只读）',type:'system',full:true},{name:'proofLinks',label:'登记凭证',type:'receipt-proof',full:true},...['金额及币种与银行记录一致','付款方与商户归属已核实','收款账户正确','到账时间及流水凭证相符'].map((text,i)=>({name:`checked${i}`,label:'核验结果',text,type:'checkbox',required:true})),{name:'checkNote',label:'核验备注',type:'textarea'}],submit:'确认入账'},
     "publish-statement": { title: "发布月度对账单", desc: "发布后生成不可覆盖的企业可见版本；信用账款付款状态仍由信用账款模块管理。", fields: [
       { name: "publishNote", label: "发布说明", type: "textarea", full: true, required: true, placeholder: "主体、周期、消费完整性、价格、折扣及调整均已核对。" }
     ], submit: "发布当前版本" },
       "review-statement": { title: "月结审核", desc: "消费明细与信用应付核对", fields: [
        { name: "reviewNote", label: "财务核对意见", type: "textarea", full: true, required: true }
     ], submit: "审核通过" },
     "review-credit-bill": { title: "审核信用账款", desc: "核对消费、价格快照、出账前抵欠、企业主体和付款截止规则。核对通过仅进入待发布，不会产生正式付款义务。", fields: [
        { name: "reviewNote", label: "财务核对意见", type: "textarea", full: true, required: true }
    ], submit: "提交核对结论" },
    "publish-credit-bill": { title: "发布正式信用账款", desc: "发布后形成企业付款义务并创建独立账款版本。补充账款截止时间取原截止与实际发布日期后第 12 个自然日的较晚者。", fields: [
      { name: "publishNote", label: "正式发布记录", type: "textarea", full: true, required: true }
    ], submit: "发布正式账款" },
    "refund-request": { title: "申请消费退款", desc: "按原调用支付构成拆分现金/信用退款；信用部分再按已偿/未偿构成分配。待审批金额先占用可退额度，批准后才执行账务变更。", fields: [
      ...(modal.differenceId?[]:[{name:'source',label:'核查来源',type:'select',required:true,options:['客户工单','计费核查','厂商回调核查'].map(value=>({value,label:value}))}]),
      { name: "amount", label: "申请退款金额（CNY）", type: "number", min: 0.01, step: "0.01", required: true, help: `本次最多可退 ${money(modal.remaining || modal.maxAmount || 0)}。` },
      { name: "reason", label: "退款原因", type: "textarea", full: true, required: true },
      { name: "evidence", label: "关联凭证 / 客户工单", type: "text", full: true, required: true }
    ], submit: "提交授权审批" },
    "approve-refund": { title: "审批并执行退款", desc: "批准后系统按原调用现金/信用支付构成计算；未偿信用减少并释放占用，已偿信用退款回现金并继续自动抵欠。", fields: [
      { name: "approvalNote", label: "审批依据", type: "textarea", full: true, required: true }
    ], submit: "批准并执行" },
    "reject-refund": { title: "驳回退款申请", desc: "驳回不改变原调用、账户现金或信用欠款。请说明原因并保留审计记录。", fields: [
      { name: "approvalNote", label: "驳回原因", type: "textarea", full: true, required: true }
    ], submit: "驳回申请" },
    "reversal-request": { title: "申请资金冲正", desc: "提交后锁定相关到账及抵欠资金，由另一位财务审核人员审批。", fields: [
      { name: "reversalType", label: "冲正类型", type: "select", required: true, options: [{ value: "distribution_error", label: "仅分配错误（保留真实到账）" }, { value: "receipt_error", label: "到账记录本身错误（撤销资金影响）" }] },
      { name: "targetMerchantId", label: "正确商户（仅分配错误时填写）", type: "select", required: false, options: fundOpts },
      { name: "reason", label: "冲正原因及依据", type: "textarea", full: true, required: true },
      { name: "evidence", label: "关联凭证 / 银行流水核验材料", type: "text", full: true, required: true }
    ], submit: "提交独立授权审批" },
    "approve-reversal": { title: "审批并执行资金冲正", desc: "执行前系统复核来源流水、受影响账款及可逆现金；操作以反向流水追加，原流水不删除。", fields: [
      { name: "approvalNote", label: "审批依据", type: "textarea", full: true, required: true }
    ], submit: "批准并执行冲正" },
    "reject-reversal": { title: "驳回冲正申请", desc: "驳回后解除本次冲正锁定，不改变原入账及抵欠结果。", fields: [
      { name: "approvalNote", label: "驳回原因", type: "textarea", full: true, required: true }
    ], submit: "驳回申请" },
    "confirm-statement": { title: "确认本期对账单", desc: "确认表示认可当前版本费用，不代表付款或授信恢复。请核对单号、版本及金额。", fields: [
      { name: "ack", label: "确认声明", type: "checkbox", full: true, required: true, text: "我已核对当前版本的汇总和明细；确认不会重复扣款，也不代表已经付款。" }
    ], submit: "确认此版本" },
    "submit-dispute": { title: "提交账单异议", desc: "请具体指出模型、用量、价格或费用调整问题。异议不会自动延长付款期限。", fields: [
      { name: "description", label: "问题描述", type: "textarea", full: true, required: true }
    ], submit: "提交异议" },
    "reply-dispute": { title: "回复企业异议", desc: "异议结论、对账单更正和信用应收调整分别留痕；异议本身不改变付款义务。", fields: [
      ...(modal.item?.status==='待财务核查'?[{name:'nextStep',label:'核查结论',type:'select',required:true,options:[{value:'nochange',label:'账单无误'},{value:'correction',label:'需要更正'}]}]:[]),
      {name:'basis',label:'核查依据',type:'textarea',full:true,required:true},
      {name:'reply',label:'给客户的回复',type:'textarea',full:true,required:true,placeholder:'说明核对结果；如已更正，请说明更正明细、差额及付款影响。'},
      {name:'proof',label:'回复凭证',type:'file',multiple:true,full:true,accept:'.pdf,.png,.jpg,.jpeg,.xlsx,.xls,.doc,.docx'}
    ], submit: "发送回复" },
    "create-correction": { title: "创建月度对账单与信用账款更正版", desc: "基于当前已发布版本创建新草稿。原版本与还款流水保留；更正发布后按差额生成信用账款新版本，不覆盖原账款。", fields: [
      { name: "reason", label: "更正原因与依据", type: "textarea", full: true, required: true },
    ], submit: "创建更正草稿" },
    "set-time": { title: "调整模拟时间", desc: "仅改变本地演示中的时间，用于核对付款截止、逾期及额度有效期；不会修改真实时间。", fields: [
      { name: "simTime", label: "模拟时间（北京时间）", type: "datetime-local", required: true }
    ], submit: "应用模拟时间" },
    'report-exception':{title:'登记异常',desc:'登记后由当前责任人跟进，原业务记录和金额保持不变。',fields:[
      {name:'source',label:'关联业务记录',type:'select',options:modal.records||[],disabled:!!modal.initial?.source,full:true,required:true},
      {name:'severity',label:'优先级',type:'select',options:['高','中','低'].map(value=>({value,label:value})),required:true},
      {name:'dueAt',label:'处理时限',type:'datetime-local',required:true},
      {name:'summary',label:'问题说明',type:'textarea',full:true,required:true}
    ],submit:'提交异常'},
    "resolve-exception": { title: "处理异常", desc: "记录处理说明并更新负责人 / 状态。涉及资金的异常应先保证资金锁定和流水可追溯。", fields: [
      { name: "resolution", label: "处理说明", type: "textarea", full: true, required: true },
      { name: "result", label: "处理结果", type: "select", required: true, options: [{ value: "处理中", label: "继续处理中" }, { value: "待复核", label: "等待复核" }, { value: "已关闭", label: "已处理并关闭" }] }
    ], submit: "保存处理记录" }
  };
  const definition = definitions[modal.kind] || { title: "确认操作", desc: "提交后写入演示审计记录。", fields: [], submit: "确认" };
  const initial = useMemo(() => {
    const values = { ...(modal.initialRequest || {}), ...(modal.initial || {}) };
    if (modal.kind === "credit-request") {
      const selected = data.accounts.find(a=>a.merchantId===values.merchantId);
      values.type = action;
      values.effectiveAt = modal.initialRequest?.effectiveAt ? nowInput(modal.initialRequest.effectiveAt) : nowInput(modal.simTime);
      values.expiresAt = modal.initialRequest?.expiresAt ? nowInput(modal.initialRequest.expiresAt) : '';
      if(modal.adjustmentSource){
        const r=modal.adjustmentSource,ext=action==='延停',config=selected.extension||{};
        values.amount=ext?config.riskCap:selected.tempLimit;
        values.expiresAt=nowInput(ext?config.until:selected.tempUntil);
        if(ext)Object.assign(values,{scope:config.scope??r.scope,creditCap:config.creditCap??r.creditCap,repaymentPlan:r.repaymentPlan});
      }
      values.summaryCycle = "自然月";
      values.billingRule = "默认次月 3 日 18:00 前";
      values.paymentRule = "默认次月 15 日 23:59:59；特殊约定审批配置";
      values.businessContact = "陈予安 · 商务运营";
      values.financeContact = "待企业提供财务联系人";
      values.verificationEvidence = modal.initialRequest?.verificationEvidence || [];
      values.contractAgreement = modal.initialRequest?.contractAgreement || [];
      if(modal.initialRequest){for(const key of ['summaryCycle','billingRule','paymentRule','businessContact','financeContact'])values[key]=modal.initialRequest[key]??'';}
      values.systemRecords = "提交人：当前商务运营身份；审批人：待授权审批；审批结果：待审批";
      if(action==='延停') {
        values.effectiveAt=values.effectiveAt.slice(0,10);
        values.expiresAt=values.expiresAt.slice(0,10);
        const source=modal.initialRequest||modal.adjustmentSource;
        values.totalCreditLimit=source?.totalCreditLimit??'';
        const oldId=source?.selectedBillId||(source?.billIds?.length===1?source.billIds[0]:'');
        values.billId=modal.extensionBills(data.receivables,values.merchantId,modal.simTime).some(b=>b.id===oldId)?oldId:'';
      }
    }
    if (modal.kind === "receipt-confirm") {
      const r=modal.item;values.summary=`${r.payer} → ${r.collectionAccount||'历史银行记录'}　${r.currency} ${r.amount}　到账时间 ${r.receivedAt}　商户 ${r.merchantId}　登记人 ${r.registeredBy||'历史记录'}`;
      values.merchantId = modal.item?.merchantId || data.accounts[0]?.merchantId || "";
      values.amount = modal.item?.amount || "";
      values.receivedAt = nowInput(modal.item?.receivedAt || "2026-11-16 15:08");
    }
    if (modal.kind === "set-time") values.simTime = nowInput(modal.simTime || "2026-11-17 10:00");
     if (modal.kind === "publish-statement") values.publishNote = "已核对主体、周期、消费完整性、实际价格、客户折扣与调整；汇总、明细及导出数据一致。";
      if (modal.kind === "review-statement") values.reviewNote = `已核对 ${modal.item?.period || "本期"} 主体、消费明细、价格快照及费用调整；汇总与明细一致。`;
     if (modal.kind === "review-credit-bill") { values.reviewResult = "pass"; values.reviewNote = `已核对 ${modal.item?.period || "本期"} 消费明细、价格快照、抵欠记录、商户主体与付款规则；补充账款不覆盖原账款。`; }
    if (modal.kind === "publish-credit-bill") values.publishNote = `财务核对通过，正式发布 ${modal.item?.type || "信用账款"}；保留原消费账期及关联记录。`;
    if (modal.kind === "refund-request") values.amount = modal.remaining || modal.maxAmount || "";
    if (modal.kind === "reversal-request") {
      values.reversalType = "distribution_error";
      values.targetMerchantId = data.accounts.find(a=>a.merchantId!==(modal.item?.currentMerchantId||modal.item?.merchantId))?.merchantId || "";
    }
    if (modal.kind === "approve-refund" || modal.kind === "reject-refund") values.approvalNote = modal.kind === "approve-refund" ? "已复核原调用支付构成、剩余可退金额及客户凭证，批准按原路径退款并自动抵欠。" : "申请依据不足，退回补充凭证；本次不改变账务。";
    if (modal.kind === "approve-reversal" || modal.kind === "reject-reversal") values.approvalNote = modal.kind === "approve-reversal" ? "已复核银行流水、商户归属、分配关联及冲正影响，批准按原流水追加反向记录。" : "冲正依据不足，维持原资金流水并解除本次申请锁定。";
    if (modal.kind === 'create-correction') values.amounts = {};
    if (modal.kind === 'reply-dispute') {values.nextStep='nochange';values.basis=modal.item.investigation||'';}
    if (modal.kind === "resolve-exception") values.result = "已关闭";
    return values;
  }, [modal.kind, modal.id, modal.item?.id, modal.initialRequest?.id, modal.adjustmentSource?.id]);
  const [values, setValues] = useState(initial);
  const refundForm=modal.kind==='refund-request', refundReview=['approve-refund','reject-refund'].includes(modal.kind);
  const currentRefund=refundForm?{callId:modal.item.callId,requestedAmount:Number(values.amount),differenceId:modal.differenceId}:refundReview?modal.item:null;
  const call=currentRefund && data.calls.find(c=>c.callId===currentRefund.callId);
  const trial=currentRefund && window.buildRefundPlan(data,currentRefund,data.clock||'2026-11-17 10:00');
  const difference=currentRefund?.differenceId && window.correctionRefundRows(data).find(r=>r.key===currentRefund.differenceId);
  const reversalReview=modal.kind==='approve-reversal';
  const reversalPlan=reversalReview && window.buildReversalPlan(data,modal.item,data.clock||'2026-11-17 10:00');
  const [uploadCount,setUploadCount]=useState(0);
  const needsCorrection=modal.kind==='reply-dispute' && values.nextStep==='correction';
  const revising=modal.kind==='revise-statement';
  const correction = revising ? window.draftRevision(modal.item,data,values.amounts,values.reason,modal.simTime) : modal.kind==='create-correction' && window.prepareFeeCorrection(modal.item,data,values.amounts);
  const base=correction?.base || modal.item;
  const reviewing = modal.kind === "review-statement";
  const publishing = modal.kind === "publish-statement";
  const source = (reviewing || publishing) && data.statements.find(s=>s.id === modal.item.id);
  const signature = source && signatureFor(source, preview);
  const changed = publishing && source && source.reviewedSignature !== signature;
  const selectedAccount=data.accounts.find(a=>a.merchantId===values.merchantId);
  const extensionForm=modal.kind==='credit-request' && action==='延停';
  const visibleFields = modal.kind !== 'credit-request' ? definition.fields.filter(f=>!needsCorrection || !['reply','proof'].includes(f.name)) : extensionForm ? [
    {name:'merchantId',label:'企业名称',type:'select',options:requestMerchantOpts.filter(o=>modal.eligibleIds.includes(o.value)),disabled:!!modal.initial?.merchantId,required:true},
    {name:'type',label:'申请事项',type:'system'},
    {name:'billId',label:'关联逾期账单',type:'select',options:modal.extensionBills(data.receivables,values.merchantId,modal.simTime).map(b=>({value:b.id,label:`${b.id} · ${b.period}`})),disabled:!selectedAccount,required:true},
    {name:'totalCreditLimit',label:'总信用额度上限',type:'number',min:0.01,step:'0.01',required:true,help:selectedAccount?`企业当前有效授信额度：${money(modal.effectiveLimit(selectedAccount))}（基础额度＋生效中的临时额度）`:'选择企业后显示其当前有效授信额度。'},
    {name:'effectiveAt',label:'生效日期',type:'date',required:true},{name:'expiresAt',label:'失效日期',type:'date',required:true},
    {name:'repaymentPlan',label:'回款计划',type:'textarea',full:true,required:true},{name:'purpose',label:'申请原因及说明',type:'textarea',full:true,required:true}
  ] : requestFields.filter(f=>action==='授信开通'||['merchantId','type','effectiveAt','purpose','systemRecords',...(P.timed(action)?['expiresAt']:[]),...(P.monetary(action)?['amount']:[])].includes(f.name)).map(f=>{
      if(f.name==='merchantId') return {...f,options:requestMerchantOpts.filter(o=>modal.eligibleIds?.includes(o.value)),disabled:!!modal.initial?.merchantId,help:selectedAccount?(action==='授信开通'&&selectedAccount.status==='已关闭'?`当前账户已关闭，可重新申请授信开通；本次不受历史授信期限重叠限制。`:action==='延停'?`仅列出有逾期未偿账款的生效中授信企业；其他事项的在途申请不影响延停申请。`:`当前状态：${selectedAccount.status}；基础授信期：${selectedAccount.effectiveAt} 至 ${selectedAccount.expiresAt}；基础额度 ${money(selectedAccount.baseLimit)}。`): action==='授信开通'?'支持首次开通或申请不重叠的新授信期。':action==='延停'?'仅列出有逾期未偿账款的生效中授信企业。':'仅列出符合申请条件且无在途申请的企业。'};
     if(f.name==='amount') return {...f,label:({'额度调整':'调整后基础额度','临时额度':'本期临时额度总额','延停':'总风险上限'}[action]||'基础授信额度')+'（CNY）',help:action==='临时额度'?`原临时额度 ${money(P.activeTemp(selectedAccount,modal.simTime)?selectedAccount.tempLimit:0)}；填写调整后的总额。`:action==='延停'?'仅用于限定逾期豁免，不增加额度。':action==='额度调整'?`仅填写调整后额度和生效时间；失效时间沿用当前授信期限 ${selectedAccount?.expiresAt||'—'}，生效时间不能晚于该时间。`:''};
    return f;
  });
  const [error, setError] = useState("");
  const field = (item) => {
    const value = values[item.name] ?? "";
    const setValue = (v) => setValues(prev => ({ ...prev, [item.name]: v }));
    if(item.type==='receipt-proof')return <div>{modal.item?.proof?.length?modal.item.proof.map((f,i)=><a key={i} href={f.dataUrl} download={f.name}>{f.name}　</a>):'历史记录无上传附件'}</div>;
    if (item.type === "select") return <select className="form-control" value={value} disabled={item.disabled} required={item.required} onChange={e => {
      const selected = e.target.value;
      if (modal.kind === "credit-request" && item.name === "merchantId") {
        const account = data.accounts.find(a=>a.merchantId===selected);
        if(extensionForm){setValues({...initial,merchantId:selected,billId:'',totalCreditLimit:'',expiresAt:P.activeExtension(account,modal.simTime)?account.extension.until.slice(0,10):''});return;}
        setValues({...initial,merchantId:selected,type:action,expiresAt:action==='临时额度'&&P.activeTemp(account,modal.simTime)?nowInput(account.tempUntil):action==='延停'&&P.activeExtension(account,modal.simTime)?nowInput(account.extension.until):'',amount:action==='临时额度'&&P.activeTemp(account,modal.simTime)?account.tempLimit:action==='延停'&&P.activeExtension(account,modal.simTime)?account.extension.riskCap:''});
      } else setValue(selected);
    }}><option value="">请选择</option>{item.options.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}</select>;
    if (item.type === "textarea") return <textarea className="form-control textarea" value={value} required={item.required} placeholder={item.placeholder || "请填写具体项目、依据或处理说明"} onChange={e => setValue(e.target.value)} />;
    if (item.type === "file") return <div className="file-upload"><input className="form-control file-control" type="file" accept={item.accept} multiple={item.multiple} required={item.required && (!Array.isArray(value) || value.length === 0)} onChange={e => {
      const files = Array.from(e.target.files || []);
      if(item.name==='proof'&&files.some(file=>!item.accept.split(',').some(ext=>file.name.toLowerCase().endsWith(ext)))){setError('凭证格式不支持，请选择图片、PDF、Word 或 Excel 文件。');e.target.value='';return;}
      if (files.some(file => file.size > 5 * 1024 * 1024)) { setError("单个上传文件不能超过 5 MB。"); e.target.value = ""; return; }
      if (!files.length) return;
      setUploadCount(n=>n+1);
      Promise.all(files.map(file => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve({ name: file.name, size: file.size, type: file.type || "application/octet-stream", lastModified: file.lastModified, dataUrl: reader.result });
        reader.onerror = reject;
        reader.readAsDataURL(file);
      }))).then(uploaded => { setError(""); setValues(prev => ({ ...prev, [item.name]: item.multiple ? [...(Array.isArray(prev[item.name]) ? prev[item.name] : []), ...uploaded] : uploaded })); }).catch(() => setError("文件读取失败，请重新选择。")).finally(()=>setUploadCount(n=>n-1));
    }} />{Array.isArray(value) && value.length > 0 && <div className="file-list">{value.map((file, index) => <span className="file-chip" key={`${file.name}-${index}`}><Icon name="file" size={12} />{file.name}<button type="button" aria-label={`移除 ${file.name}`} onClick={() => setValue(value.filter((_, i) => i !== index))}>×</button></span>)}</div>}</div>;
    if (item.type === "checkbox") return <label className="checkbox-row"><input type="checkbox" checked={!!value} required={item.required} onChange={e => setValue(e.target.checked)} /><span>{item.text}</span></label>;
    if (item.type === "system") return <div className="system-field"><Icon name="lock" size={13} /><span>{item.display??value}</span></div>;
    return <input className="form-control" type={item.type || "text"} value={value} min={item.min} max={item.max || modal.maxAmount} step={item.step} required={item.required} placeholder={item.placeholder || ""} onChange={e => setValue(e.target.value)} />;
  };
  const submit = (e) => {
    e.preventDefault();
    if (modal.kind === 'credit-request' && !extensionForm && P.monetary(action) && !(Number(values.amount)>0)) { setError('申请金额必须大于 0。'); return; }
    if (modal.kind === "credit-request" && values.type === "授信开通" && (!values.verificationEvidence?.length || !values.contractAgreement?.length)) { setError("请上传企业及经办核验依据、合同 / 协议文件。"); return; }
    if (modal.kind === "refund-request" && (Number(values.amount) <= 0 || Number(values.amount) > Number(modal.remaining || 0))) { setError("退款金额必须大于 0 且不能超过剩余可退金额。"); return; }
    if (modal.kind === "reversal-request" && values.reversalType === "distribution_error" && (!values.targetMerchantId || values.targetMerchantId === (modal.item?.currentMerchantId||modal.item?.merchantId))) { setError("分配错误冲正必须选择与当前归属不同的正确商户。"); return; }
    if (modal.kind === "confirm-statement" && !values.ack) { setError("请先勾选确认声明。"); return; }
    setError("");
    onSubmit(modal,values);
  };
  if (reviewing) return <window.Panel title="月结审核" icon="approval"><form onSubmit={submit}>
    {preview?.impact && <CreditInvoicePreview preview={preview}/>}
    {source.returnReason && <p className="warning-box">上次退回原因：{source.returnReason}</p>}
    <label className="form-field"><span className="form-label">财务核对意见 *</span>
      <textarea className="form-control" required value={values.reviewNote} onChange={e=>setValues({...values,reviewNote:e.target.value})}/>
    </label>{error && <div className="warning-box">{error}</div>}
    {modal.selfReview&&<p className="warning-box">本轮金额由当前人员修订，须由另一名财务审核。</p>}
    <div className="modal-foot">{source.replacesId && source.submitter && <Button onClick={()=>onWorkflow('return-statement',source)}>退回修改</Button>}<Button onClick={()=>onWorkflow('revise-statement',source)}>修订账单</Button><Button type="submit" kind="btn-primary" disabled={modal.selfReview || !source.checksComplete || preview?.ready === false}>审核通过</Button></div>
  </form></window.Panel>;
  return <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}><form className="modal" onSubmit={submit}>
    <div className="modal-head"><div><div className="modal-title">{modal.initialRequest?'修改后重新提交':modal.adjustmentSource?`${action}调整申请`:definition.title}</div><div className="modal-desc">{modal.initialRequest?`原单 ${modal.initialRequest.id} · 驳回原因：${modal.initialRequest.rejectionReason||'历史记录未留存原因'}`:modal.adjustmentSource?`源申请 ${modal.adjustmentSource.id} · ${definition.desc}`:definition.desc}</div></div><button className="icon-button" type="button" onClick={onClose} aria-label="关闭"><Icon name="close" size={14} /></button></div>
     <div className="modal-body">{preview && <CreditInvoicePreview preview={preview}/>}
       {call&&<div className="notice-card"><div><b>{call.merchant} · {call.callId}</b><p>{call.model} · {call.completedAt} · 原现金 {money(call.cashPaid)} / 原信用 {money(call.creditPaid)} · 累计已退 {money(call.refundedTotal||0)}</p>{difference&&<p>{difference.statement.id} · 费用调减 {money(difference.reduction)} · 更正已减欠 {money(difference.reducedDebt)}</p>}{refundReview&&<p>{modal.item.requester} · {modal.item.source||'原消费'} · {modal.item.reason} · 凭证：{modal.item.evidence}</p>}{trial.plan?<p>本次申请 {money(currentRefund.requestedAmount)}：拟减欠 {money(trial.plan.unpaidCreditRefund)}，拟退现金余额 {money(trial.plan.cashReturned)}。预计后续抵欠 {money(trial.plan.cashReturned-trial.plan.cashRetained)}，留存现金 {money(trial.plan.cashRetained)}。</p>:<p>{trial.error}</p>}</div></div>}
       {reversalReview&&<div className="notice-card"><div><b>{modal.item.receiptId} · {modal.item.type==='receipt_error'?'撤销错误入账':'保留真实到账，纠正分配'}</b><p>{modal.item.reason} · 凭证：{modal.item.evidence}</p>{reversalPlan.error?<p>{reversalPlan.error}</p>:[modal.item.sourceMerchantId,modal.item.targetMerchantId].filter(Boolean).map(id=>{const before=ReceiptPolicy.merchants(data).find(a=>a.merchantId===id),after=ReceiptPolicy.merchants({...data,...reversalPlan}).find(a=>a.merchantId===id);return before&&after&&<p key={id}>{before.merchant}：现金 {money(before.cash)} → {money(after.cash)}；信用占用 {money(before.used)} → {money(after.used)}</p>;})}</div></div>}
       {modal.kind==='reply-dispute' && <p className="notice-card">{modal.item.statementId} · {modal.item.description}{modal.item.correctionId && `　更正后：${modal.item.correctionId}`}</p>}
       {changed && <div className="warning-box"><b>审核依据已变化或缺少审核快照，需要重新复核。</b><p>已审应付：{source.reviewedPayable == null ? '未记录' : money(source.reviewedPayable)} · 当前应付：{money(preview?.amount)}</p></div>}
       {revising && modal.item.returnReason&&<p className="warning-box">{modal.item.problem} · 退回原因：{modal.item.returnReason}</p>}
       <div className="form-grid">{visibleFields.map(f => <label key={f.name} className={`form-field ${f.full ? "full" : ""}`}><span className="form-label">{f.label}{f.required && <span className="required">*</span>}</span>{field(f)}{f.help && <span className="form-help">{f.help}</span>}</label>)} </div>{error && <div className="warning-box" style={{ marginTop: 13 }}>{error}</div>}</div>
     {correction&&<div className="correction-preview"><h3>费用调整明细</h3><div className="table-wrap"><table><thead><tr><th>支付方式</th><th>消费明细</th><th>基准金额</th><th>拟调整差额（元）</th></tr></thead><tbody>{base.details.map((d,i)=>{
       if (d.sourceIndex!=null || !['现金','信用'].includes(d.settlement)) return null;
       const current=base.details.filter(row=>row.sourceIndex===i).reduce((sum,row)=>sum+Number(row.amount),Number(d.amount));
       return <tr key={i}><td>{d.settlement}</td><td>{d.model}<span className="table-sub">{d.service} · {d.version}</span></td><td>{money(current)}</td><td><input className="form-control" type="number" step="0.01" placeholder="0.00" aria-label={`${d.settlement}差额：${d.model}（第 ${i+1} 行）`} value={values.amounts[i]??''} onChange={e=>setValues({...values,amounts:{...values.amounts,[i]:e.target.value}})}/></td></tr>;
     })}</tbody></table></div><CorrectionImpact impact={correction.impact} version={Number(modal.item.version)+(revising?0:1)}/></div>}
     <div className="modal-foot"><Button onClick={onClose}>取消</Button>{publishing && (source.replacesId && source.submitter ? <Button onClick={()=>onWorkflow('return-statement',source)}>退回修改</Button> : <Button onClick={()=>onWorkflow('revise-statement',source)}>修订账单</Button>)}<Button type="submit" disabled={uploadCount>0 || Boolean(correction && ((!revising&&!correction.entries.length) || correction.impact.issue)) || (preview && !preview.ready) || changed} kind="btn-primary">{needsCorrection?'发起或关联更正':definition.submit}</Button></div>
  </form></div>;
}

Object.assign(window, { CreditMeterVisual, DashboardPage, CustomerManagement });
