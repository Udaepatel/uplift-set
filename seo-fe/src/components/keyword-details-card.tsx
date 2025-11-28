"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Keyword } from "@/store/dataStore";

interface KeywordDetailsCardProps {
  keyword: Keyword;
}

export function KeywordDetailsCard({ keyword }: KeywordDetailsCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{keyword.keyword}</CardTitle>
      </CardHeader>
      <CardContent>
        <div>
          <p className="text-sm text-muted-foreground">Difficulty</p>
          <p className="text-lg font-semibold">{keyword.keywordDiffculty}%</p>
        </div>
      </CardContent>
    </Card>
  );
}

