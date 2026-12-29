// Standalone desktop edition only. This adapter is never included in the mini tool.
(function(){
  'use strict';
  if(window.xhs)return;
  const {key}=window.platform;
  window.platform={
    host:true,
    artSource(name){
      const local=document.getElementById('art-'+name);
      return local?local.content.textContent:'./'+name+'.jpg';
    },
    outputs(){
      return {download(image){
        const link=document.createElement('a');
        link.href=image;link.download='规则怪谈洗衣店.jpg';link.click();
      }};
    },
    async load(){
      const raw=localStorage.getItem(key);
      return raw===null?null:JSON.parse(raw);
    },
    async save(raw){
      localStorage.setItem(key,raw);
      return localStorage.getItem(key)===raw;
    }
  };
})();
