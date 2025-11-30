#include<iostream>
using namespace std;
int main()
{
	int n,m,v,min,max;
	cin>>n;
	for(int i=1;i<=n;i++)
	{
		cin>>m>>v;
		if(i==1)
		{
			max=m+v;
			min=m+v;
		}
		else
		{
			if(min>m+v)
			{
				min=m+v;
			}
			if(max<m+v)
			{
				max=m+v;
			}
		}
	}
	cout<<max-min;
	return 0;
}
