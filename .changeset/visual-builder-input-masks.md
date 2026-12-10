---
'@nocobase/app-plugin-visual-builder': minor
---

Visual builder forms put in the dots, dashes and slash of a CPF, CNPJ or CEP field as the person types, and every value of a field with a format is stored one way: a CPF as `000.000.000-00`, a CNPJ as `00.000.000/0000-00`, a CEP as `00000-000`, a Brazilian telephone as `(00) 00000-0000` and an e-mail address in lower case. A unique field and the CSV import now see `52998224725` and `529.982.247-25` as the same CPF. Records saved earlier keep their values until the field is written again.
