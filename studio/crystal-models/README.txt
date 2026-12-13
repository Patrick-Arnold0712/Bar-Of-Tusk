VESPER · 玻璃器皿
三个 GLB 均从 vessels.js 的参数化轮廓生成，单位米。运行场景使用相同函数实时创建几何体，液体、折射着色器、碰撞体、音效属于模拟器而非 GLB。
参考：Kenney / Glass Wine（CC0）https://poly.pizza/m/laPUjurMUD
下载文件：studio/kenney.glb，仅用于测量杯足和杯梗的比例，未直接嵌入场景。
高球杯、水晶古典杯为独立重建；马天尼杯的足梗基于上述参考重新调整，锥形杯身独立重建。
生成：在 studio 下运行 node export-crystal.mjs
测试：node crystal-physics.mjs；node crystal-test.cjs；node live-crystal.cjs
回退：将 before-crystal 中与 crystal.diff 同名的原文件和 studio.js 复制回 studio 覆盖，刷新页面。新增的 vessels.js 不会被旧版引用。
