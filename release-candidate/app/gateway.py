"""Bounded provider calls; retry only explicit rejection before execution."""
import asyncio, os, httpx

async def generate(brief: str, base: str, key: str, model: str) -> tuple[str,int,int]:
    async with httpx.AsyncClient(timeout=httpx.Timeout(60,connect=10),follow_redirects=False) as client:
        for attempt in range(3):
            response=await client.post(base.rstrip('/')+'/chat/completions',headers={'Authorization':'Bearer '+key},json={'model':model,'messages':[{'role':'user','content':brief}],'max_tokens':1000})
            if response.status_code==429 and attempt<2:
                await asyncio.sleep(2**attempt)
                continue
            response.raise_for_status()
            data=response.json(); text=data['choices'][0]['message']['content']; usage=data.get('usage') or {}
            if not isinstance(text,str): raise ValueError('Invalid provider response')
            return text,max(0,int(usage.get('prompt_tokens',0))),max(0,int(usage.get('completion_tokens',0)))
    raise RuntimeError('Retry exhausted')
